// Builds data/recipes.json and public/photos from a checkout of
// https://github.com/ronaldl29/public-domain-recipes (Unlicense).
// Usage: node scripts/import-recipes.ts <checkout>
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { ingredient } from '../src/domain/catalogue.ts';
import { parseLine } from '../src/domain/parse.ts';
import type { Course, Recipe } from '../src/domain/types.ts';

const source = process.argv[2];
if (!source) throw new Error('Pass the path of a public-domain-recipes checkout.');
const root = join(import.meta.dirname, '..');
const chosen = JSON.parse(readFileSync(join(root, 'data/selection.json'), 'utf8')) as {
  courses: Record<Course, string[]>;
  titles: Record<string, string>;
  notes: Record<string, string>;
  minutes: Record<string, number>;
  serves: Record<string, number>;
  noPhoto: string[];
};

const plain = (text: string) => text.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/(\*\*|__|\*|`)/g, '').replace(/(^|\s)_([^_]+)_/g, '$1$2').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

function shorten(text: string): string {
  const sentences = plain(text).replace(/^author: \S+ /, '').match(/[^.!?]+[.!?]*/g) ?? [];
  let out = '';
  for (const sentence of sentences) {
    if (out && (out + sentence).length > 170) break;
    out += sentence;
  }
  return out.length > 230 ? '' : out.trim();
}

function minutesIn(text: string): number {
  let total = 0;
  for (const match of text.matchAll(/(\d+(?:[.,]\d+)?|½)(?:\s*(?:-|–|to)\s*(\d+(?:[.,]\d+)?))?\s*(h|m)/gi)) {
    const value = (match[2] ?? match[1]!).replace(',', '.').replace('½', '0.5');
    total += parseFloat(value) * (match[3]!.toLowerCase() === 'h' ? 60 : 1);
  }
  return total;
}

const cuisines = ['italian', 'american', 'mexican', 'french', 'mediterranean', 'russian', 'spanish', 'portuguese', 'japanese', 'chinese',
  'turkish', 'swiss', 'german', 'english', 'thai', 'greek', 'dutch', 'brazilian', 'austrian', 'indian', 'vietnamese', 'ukrainian', 'filipino',
  'korean', 'moroccan', 'tunisian', 'lebanese', 'swedish', 'danish', 'finnish', 'irish', 'belgian', 'hungarian', 'peruvian', 'dominican', 'cajun',
  'israeli', 'polish', 'canadian', 'scottish', 'romanian', 'lithuanian', 'indonesian', 'egyptian', 'creole'];

const meatWords = /\b(chicken|beef|pork|bacon|ham|lamb|veal|turkey|sausage|chorizo|duck|meat|rabbit|venison|lard)\b/i;
const unmatched = new Map<string, number>();

async function build(id: string, course: Course): Promise<Recipe> {
  const file = readFileSync(join(source!, 'content', `${id}.md`), 'utf8').replace(/\r/g, '');
  const [, head = '', body = ''] = file.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
  const field = (name: string) => head.match(new RegExp(`^${name}\\s*[:=]\\s*(.*)$`, 'mi'))?.[1]?.replace(/^["']|["']\s*$/g, '').trim();
  const parts = body.split(/^##\s+/m);
  const section = (name: RegExp) => parts.slice(1).filter(part => name.test(part.split('\n')[0]!)).map(part => part.split('\n').slice(1).join('\n')).join('\n');

  const lines = section(/ingredient/i).split('\n').filter(line => /^\s*[-*+]\s+/.test(line))
    .map(line => parseLine(plain(line.replace(/^\s*[-*+]\s+/, '')))).filter(line => line.raw);
  const steps: string[] = [];
  for (const line of section(/direction|instruction|method|preparation/i).split('\n')) {
    const text = plain(line.replace(/^\s*(\d+[.)]|[-*+])\s*/, '').replace(/^#+\s*/, ''));
    if (!text) continue;
    if (/^\s*\d+[.)]/.test(line) || !steps.length || /^\s*#/.test(line) === false && /^\S/.test(line) && !/^[-*+]/.test(line)) steps.push(text);
    else steps[steps.length - 1] += ` ${text}`;
  }

  const intro = parts[0]!;
  const facts = intro.split('\n').filter(line => /^\s*[-*]\s/.test(line));
  const time = chosen.minutes[id] ?? facts.filter(line => /time|prep|cook/i.test(line)).reduce((sum, line) => sum + minutesIn(line), 0);
  const servesText = facts.find(line => /serving|serves|portion/i.test(line));
  const note = shorten(intro.split('\n').filter(line => !/^\s*[-*]\s|^\s*!\[|^#/.test(line)).join(' '));

  for (const line of lines) if (!line.item) unmatched.set(line.raw, (unmatched.get(line.raw) ?? 0) + 1);
  const contains = new Set(lines.flatMap(line => ingredient(line.item)?.flags ?? []).filter(flag => flag !== 'staple'));
  if (lines.some(line => meatWords.test(line.raw))) contains.add('meat');

  const picture = body.match(/!\[[^\]]*\]\(\/?(pix\/[^)\s]+)/)?.[1];
  const from = picture && join(source!, 'static', picture);
  const photo = Boolean(from && existsSync(from) && !chosen.noPhoto.includes(id));
  if (photo) {
    await sharp(from).rotate().resize(960, 960, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 72 }).toFile(join(root, 'public/photos', `${id}.webp`));
  }

  const tags = (field('tags') ?? '').toLowerCase();
  const cuisine = cuisines.find(name => tags.includes(name));
  return {
    id, course, photo,
    title: chosen.titles[id] ?? plain(field('title') ?? id),
    note: chosen.notes[id] ?? note,
    author: field('author')?.replace(/-/g, ' ') || null,
    cuisine: cuisine ? cuisine[0]!.toUpperCase() + cuisine.slice(1) : null,
    minutes: time || null,
    roughTime: id in chosen.minutes,
    serves: chosen.serves[id] ?? (Number(servesText?.match(/\d+/)?.[0]) || null),
    lines, steps: steps.map(step => step[0]!.toUpperCase() + step.slice(1)),
    contains: [...contains].sort(),
    known: lines.every(line => line.item),
  };
}

rmSync(join(root, 'public/photos'), { recursive: true, force: true });
mkdirSync(join(root, 'public/photos'), { recursive: true });
const recipes: Recipe[] = [];
for (const [course, ids] of Object.entries(chosen.courses) as [Course, string[]][]) {
  recipes.push(...await Promise.all(ids.map(id => build(id, course))));
}
recipes.sort((a, b) => a.title.localeCompare(b.title));
writeFileSync(join(root, 'data/recipes.json'), `[\n${recipes.map(recipe => JSON.stringify(recipe)).join(',\n')}\n]\n`);
console.log(`${recipes.length} recipes, ${recipes.filter(r => r.photo).length} photos, ${recipes.filter(r => r.known).length} fully recognised`);
if (process.argv.includes('--gaps')) console.log([...unmatched].map(([text]) => text).join('\n'));
