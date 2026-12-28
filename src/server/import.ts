import type { Draft } from '../domain/own.ts';
import { worker } from './db.ts';
import { ApiError } from './errors.ts';
import { siteUrl } from './site.ts';

export type Found = Omit<Draft, 'id' | 'course'>;

const maxBytes = 3_000_000;
/**
 * Some food blogs print what each ingredient cost, as in "1 onion (diced, $0.78)".
 * The page is a stranger's, so the work per line is bounded: long lines are left alone (the form refuses them anyway) and no part repeats freely.
 */
export const withoutPrice = (line: string) => line.length > 300 ? line
  : line.replace(/\s{0,3}\(\s{0,3}[$£€]\d{1,5}(?:\.\d{1,3})?\*{0,5}\s{0,3}\)|[,\s]{0,3}[$£€]\d{1,5}(?:\.\d{1,3})?\*{0,5}(?=\s{0,3}(?:\)|$))/g, '').trim();

const unreadable = () => new ApiError(422, 'unreadable', 'Rusk couldn’t find a recipe on that page. Copy the ingredients and steps in instead.');

/** True for addresses inside a private network, which a visitor must never reach through us. */
export function privateAddress(address: string): boolean {
  const v4 = address.toLowerCase().match(/^(?:::ffff:)?(\d+)\.(\d+)\.\d+\.\d+$/);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && (b === 168 || b === 0)) || (a === 100 && b >= 64 && b <= 127) || (a === 198 && (b === 18 || b === 19));
  }
  // Only 2000::/3 is public, and its 6to4 and Teredo ranges can hide a private address.
  return !/^[23]/.test(address) || /^(2002|2001:0?:|2001:0{1,4}:)/i.test(address);
}

/** Lets through ordinary public web addresses only. */
export function publicUrl(text: string): URL {
  const refuse = new ApiError(400, 'bad_link', 'Paste the full link to a recipe page, starting with https://');
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    throw refuse;
  }
  const host = url.hostname.replace(/\.$/, '');
  if (url.protocol === 'http:') url.protocol = 'https:';
  // The last part of a real domain is never a number, which rules out every way of writing an IP address.
  if (url.protocol !== 'https:' || url.port || url.username || url.password || !/\.[a-z][a-z0-9-]*[a-z0-9]$/i.test(host) ||
    /\.(local|localhost|internal|intranet|lan|home|corp|test|invalid|example|onion|arpa)$/i.test(host) || host === new URL(siteUrl).hostname) throw refuse;
  url.hash = '';
  return url;
}

type Fetcher = (url: string, init: { headers: Record<string, string>; redirect: 'manual'; signal: AbortSignal }) => Promise<Response>;

/**
 * Fetches from a server that has a private network behind it. The address is checked as the connection opens,
 * so a name that changes between a check and the request can't lead inside.
 */
export const guardedFetch: Fetcher = async (url, { headers, signal }) => {
  const [{ request }, { lookup }, { Readable }] = await Promise.all([import('node:https'), import('node:dns'), import('node:stream')]);
  return new Promise((resolve, reject) => {
    request(url, {
      signal, agent: false, headers: { ...headers, 'Accept-Encoding': 'identity' },
      lookup: (host, options, done) => lookup(host, { ...options, all: true }, (error, found) => {
        const wrong = error ?? (!found.length || found.some(entry => privateAddress(entry.address)) ? new Error(`${host} is not a public address`) : null);
        if (wrong) done(wrong, '', 0);
        else if (options.all) done(null, found);
        else done(null, found[0]!.address, found[0]!.family);
      }),
    }, answer => {
      const status = answer.statusCode ?? 502;
      const kept = new Headers();
      for (const name of ['content-type', 'location'] as const) if (answer.headers[name]) kept.set(name, answer.headers[name]);
      const empty = [101, 204, 205, 304].includes(status);
      if (empty) answer.resume();
      resolve(new Response(empty ? null : Readable.toWeb(answer) as ReadableStream, { status: empty ? 204 : status, headers: kept }));
    }).on('error', reject).end();
  });
};

/** Fetches a page, checking every hop, and stops once it is too big to be a recipe. */
async function readPage(start: URL, fetcher: Fetcher): Promise<string> {
  const closed = new ApiError(422, 'closed', 'That site wouldn’t let Rusk read the page. Copy the ingredients and steps in instead.');
  const signal = AbortSignal.timeout(9000);
  let url = start;
  for (let hop = 0; hop < 4; hop += 1) {
    let response: Response;
    try {
      response = await fetcher(url.href, { redirect: 'manual', signal, headers: { Accept: 'text/html', 'User-Agent': `Rusk/2.0 (${siteUrl})` } });
    } catch {
      throw closed;
    }
    const next = response.headers.get('location');
    if (response.status >= 300 && response.status < 400 && next) {
      await response.body?.cancel();
      url = publicUrl(new URL(next, url).href);
      continue;
    }
    if (!response.ok || !/html/i.test(response.headers.get('content-type') ?? '')) {
      await response.body?.cancel();
      throw closed;
    }
    const reader = response.body?.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    try {
      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        chunks.push(value);
        if (size > maxBytes) { await reader.cancel(); break; }
      }
    } catch {
      throw closed;
    }
    return Buffer.concat(chunks).toString('utf8');
  }
  throw closed;
}

const names: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'', nbsp: ' ', deg: '°', frac12: '½', frac14: '¼', frac34: '¾', ndash: '–', mdash: ', ', rsquo: '’', lsquo: '‘', eacute: 'é', egrave: 'è', ntilde: 'ñ' };
const decode = (text: string) => text.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z0-9]+);/gi, (whole, code: string) => {
  if (code[0] !== '#') return names[code.toLowerCase()] ?? whole;
  const point = code[1]!.toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
  return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : '';
});
/** Some sites escape twice, so this decodes, strips tags, and decodes once more. */
const plain = (value: unknown) => typeof value === 'string' ? decode(decode(value).replace(/<[^<>]*>/g, ' ')).replace(/\s+/g, ' ').trim() : '';

type Node = Record<string, unknown>;
const list = (value: unknown): unknown[] => Array.isArray(value) ? value : value === undefined || value === null ? [] : [value];

function findRecipe(value: unknown, depth = 0): Node | null {
  if (depth > 6 || !value || typeof value !== 'object') return null;
  if (Array.isArray(value)) {
    for (const entry of value) {
      const hit = findRecipe(entry, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  const node = value as Node;
  if (list(node['@type']).includes('Recipe') && list(node.recipeIngredient).length) return node;
  return findRecipe(node['@graph'], depth + 1) ?? findRecipe(node.mainEntity, depth + 1);
}

function readSteps(value: unknown, depth = 0): string[] {
  if (depth > 4) return [];
  return list(value).flatMap(entry => {
    if (typeof entry === 'string') return decode(entry).split(/\n+|<\/(?:p|li)>|<br\s*\/?>/i).map(plain);
    if (!entry || typeof entry !== 'object') return [];
    const node = entry as Node;
    return node.itemListElement ? readSteps(node.itemListElement, depth + 1) : [plain(node.text) || plain(node.name)];
  }).filter(Boolean);
}

/** Reads an ISO 8601 length of time such as PT1H30M. */
export function readMinutes(value: unknown): number | null {
  const parts = typeof value === 'string' ? value.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:[\d.]+S)?)?$/i) : null;
  const total = parts ? Number(parts[1] ?? 0) * 1440 + Number(parts[2] ?? 0) * 60 + Number(parts[3] ?? 0) : 0;
  return total >= 1 && total <= 2880 ? total : null;
}

/** Finds the recipe a page describes in its schema.org data. Nearly every recipe site has it, for search engines. */
export function readRecipe(html: string, source: string): Found {
  for (const [, text] of html.matchAll(/<script[^>]{0,300}application\/ld\+json[^>]{0,300}>([\s\S]*?)<\/script/gi)) {
    let data: unknown;
    try {
      // Raw line breaks inside strings are a common mistake.
      data = JSON.parse(text!.replace(/[\u0000-\u001f]+/g, ' '));
    } catch {
      continue;
    }
    const node = findRecipe(data);
    if (!node) continue;
    const ingredients = list(node.recipeIngredient).map(plain).map(withoutPrice).filter(Boolean);
    if (!ingredients.length) continue;
    const serves = Number(list(node.recipeYield).map(String).join(' ').match(/\d+/)?.[0]);
    const time = readMinutes(node.totalTime) ?? ((readMinutes(node.prepTime) ?? 0) + (readMinutes(node.cookTime) ?? 0) || null);
    const found: Found = {
      title: plain(node.name).slice(0, 80) || 'Untitled recipe', minutes: time, serves: serves >= 1 && serves <= 20 ? serves : null,
      ingredients, steps: readSteps(node.recipeInstructions), source,
    };
    // Nothing is cut off here. The form says what is too long, so the cook never saves a recipe with a step missing.
    if (JSON.stringify(found).length > 60_000) throw new ApiError(422, 'too_long', 'That recipe is too long for Rusk.');
    return found;
  }
  throw unreadable();
}

/** Cloudflare Workers have no private network behind them, and `global_fetch_strictly_public` keeps it so. Any other server does. */
export async function importRecipe(link: string, fetcher: Fetcher = worker() ? fetch : guardedFetch): Promise<Found> {
  const url = publicUrl(link);
  return readRecipe(await readPage(url, fetcher), url.href);
}
