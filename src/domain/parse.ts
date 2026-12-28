import { findIngredient } from './catalogue.ts';
import type { Line, Unit } from './types.ts';

const fractions: Record<string, number> = { '½': 0.5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 0.25, '¾': 0.75, '⅛': 0.125 };

const units: [RegExp, Unit, number][] = [
  [/^(kg|kgs|kilos?|kilograms?)$/, 'g', 1000], [/^(g|gr|gm|gms|grams?|gramms?)$/, 'g', 1],
  [/^(oz|ounces?)$/, 'g', 28.35], [/^(lbs?|pounds?)$/, 'g', 453.6],
  [/^(ml|millilit(er|re)s?)$/, 'ml', 1], [/^(cl)$/, 'ml', 10], [/^(dl)$/, 'ml', 100], [/^(l|lit(er|re)s?)$/, 'ml', 1000],
  [/^(quarts?|qts?)$/, 'ml', 946], [/^(pints?)$/, 'ml', 473],
  [/^(tsps?|teaspoons?)$/, 'tsp', 1], [/^(tbsps?|tbs|tablespoons?|spoonfuls?)$/, 'tbsp', 1], [/^(cups?)$/, 'cup', 1],
  [/^(cloves?)$/, 'clove', 1], [/^(cans?|tins?|jars?)$/, 'can', 1], [/^(slices?|rashers?)$/, 'slice', 1],
  [/^(bunch|bunches|handfuls?)$/, 'bunch', 1], [/^(pinch|pinches|dash|dashes)$/, 'pinch', 1],
];

const number = String.raw`(?:\d+\s*[½⅓⅔¼¾⅛]|\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?|[½⅓⅔¼¾⅛])`;
const leading = new RegExp(String.raw`^\s*(?:~|about |around |approx\.? )?(${number})(?:\s*(?:-|–|to)\s*(${number}))?\s*`, 'i');

const measure = String.raw`(?:~|about )?${number}(?:\s*-\s*${number})?\s*(?:kilograms?|kg|grams?|g|ounces?|fl oz|oz|pounds?|lbs?|millilit(?:er|re)s?|ml|lit(?:er|re)s?|l|cups?|gal)\b\.?`;
const secondMeasure = new RegExp(String.raw`^\s*(?:\/\s*)?(?:\(\s*${measure}\s*\)|${measure})\s*`, 'i');

function toNumber(text: string): number {
  const glyph = text.match(/[½⅓⅔¼¾⅛]/)?.[0];
  if (glyph) return (parseFloat(text) || 0) + fractions[glyph]!;
  const mixed = text.match(/^(?:(\d+)\s+)?(\d+)\/(\d+)$/);
  if (mixed) return Number(mixed[1] ?? 0) + Number(mixed[2]) / Number(mixed[3]);
  return parseFloat(text.replace(',', '.'));
}

function readUnit(text: string): { unit: Unit; factor: number; length: number } | null {
  const word = text.match(/^([A-Za-z]+)\.?(?:\s+|$|(?=[/(,+]))/);
  if (!word) return null;
  // A capital T is the usual shorthand for a tablespoon.
  if (word[1] === 'T') return { unit: 'tbsp', factor: 1, length: word[0].length };
  if (word[1] === 't') return { unit: 'tsp', factor: 1, length: word[0].length };
  const hit = units.find(([pattern]) => pattern.test(word[1]!.toLowerCase()));
  return hit ? { unit: hit[1], factor: hit[2], length: word[0].length } : null;
}

const rawChicken = ['chicken-breast', 'chicken-thighs', 'whole-chicken'];

function readItem(raw: string): string | null {
  // "Chicken or veggie stock" is stock. Its first half alone reads as chicken.
  if (/\b(chicken|beef|pork|fish|vegetable|veggie|veg)\s+(or|and\/or)\s+(\w+\s+)?(stock|broth|bouillon)\b/i.test(raw)) return 'broth';
  // "zucchini or bok choy" is zucchini, unless the first half names nothing we know.
  const item = (findIngredient(raw.split(/\s+or\s+/i)[0]!) ?? findIngredient(raw))?.id ?? null;
  // A recipe that starts from cooked chicken never cooks it through, so raw chicken can't stand in.
  return item && rawChicken.includes(item) && /\b(pre-?)?cooked\b/i.test(raw) ? 'cooked-chicken' : item;
}

/** Reads one recipe or shopping line such as "400g (15 oz) potatoes, peeled". */
export function parseLine(input: string): Line {
  const raw = input.replace(/\s+/g, ' ').trim();
  // "Any toppings you like, e.g. chicken" asks for nothing in particular.
  const open = /^\W*(any|whatever|other|really whatever)\b.*\b(you (want|like)|of (your )?choice)\b/i.test(raw);
  const item = open ? null : readItem(raw);
  const optional = open || /\boptional(ly)?\b|to taste|for garnish|(?<!decide )if (you )?(want|like|desired)/i.test(raw);
  const amount = raw.match(leading);
  if (!amount) return { raw, rest: raw, qty: null, unit: null, item, optional };
  const value = toNumber(amount[2] ?? amount[1]!);
  let rest = raw.slice(amount[0].length);
  const found = readUnit(rest);
  if (found) rest = rest.slice(found.length);
  // A second measure, as in "1 cup/240 ml" or "400g (14 oz)", repeats the first and would be wrong once scaled.
  rest = rest.replace(/^\+\s*(?![\d½⅓⅔¼¾⅛\s])/, '').replace(secondMeasure, '')
    .replace(/^\s*(?:of|x)\s+/i, '').trim();
  if (!Number.isFinite(value) || value <= 0 || !rest || /^(or|and|\+|each|to|\/|-)(\s|$)|^(cm|mm|inch|in)\b/i.test(rest)) return { raw, rest: raw, qty: null, unit: null, item, optional };
  // "2 garlic cloves" counts cloves, so the word mustn't come twice. A whole head is one piece.
  const cloves = !found && item === 'garlic' && !/\b(heads?|bulbs?)\b/i.test(rest);
  if (cloves) rest = rest.replace(/\b(garlic) cloves?\b|\bcloves? of (?=(?:\w+ )*garlic\b)/i, '$1');
  return { raw, rest, qty: value * (found?.factor ?? 1), unit: found?.unit ?? (cloves ? 'clove' : 'piece'), item, optional };
}

const cups: Partial<Record<Unit, number>> = { tsp: 4.93, tbsp: 14.79, cup: 236.6, ml: 1 };

/** Adds two amounts when they measure the same thing, or returns null. */
export function addAmounts(a: { qty: number; unit: Unit }, b: { qty: number; unit: Unit }): { qty: number; unit: Unit } | null {
  if (a.unit === b.unit) return { qty: a.qty + b.qty, unit: a.unit };
  const left = cups[a.unit];
  const right = cups[b.unit];
  return left && right ? { qty: a.qty * left + b.qty * right, unit: 'ml' } : null;
}

function fraction(value: number): string {
  const whole = Math.floor(value + 0.04);
  const part = value - whole;
  const glyph = Object.entries({ '⅛': 0.125, '¼': 0.25, '⅓': 1 / 3, '½': 0.5, '⅔': 2 / 3, '¾': 0.75 })
    .find(([, size]) => Math.abs(part - size) < 0.06)?.[0];
  if (part < 0.06) return String(whole);
  if (glyph) return `${whole || ''}${glyph}`;
  return String(Math.round(value * 10) / 10);
}

const round = (value: number, step: number) => Math.max(step, Math.round(value / step) * step);
const plural = (value: number, one: string, many = `${one}s`) => `${fraction(value)} ${value > 1.05 ? many : one}`;

export function formatAmount(qty: number, unit: Unit, system: 'us' | 'metric' = 'us'): string {
  switch (unit) {
    case 'g':
      if (system === 'us') return qty >= 340 ? `${fraction(round(qty / 453.6, 0.25))} lb` : `${fraction(round(qty / 28.35, qty < 28 ? 0.25 : 1))} oz`;
      return qty >= 1000 ? `${Math.round(qty / 50) / 20} kg` : `${qty < 10 ? Math.round(qty) || 1 : round(qty, 5)} g`;
    case 'ml':
      if (system === 'us') return qty >= 55 ? plural(round(qty / 236.6, 0.25), 'cup') : `${fraction(round(qty / 14.79, 0.5))} tbsp`;
      return qty >= 1000 ? `${Math.round(qty / 50) / 20} l` : `${round(qty, 5)} ml`;
    case 'tsp':
      if (qty >= 3) return formatAmount(qty / 3, 'tbsp', system);
      return `${fraction(qty)} tsp`;
    case 'tbsp':
      if (qty >= 8 && system === 'us') return plural(round(qty / 16, 0.25), 'cup');
      return `${fraction(qty)} tbsp`;
    case 'cup': return system === 'metric' ? formatAmount(qty * 236.6, 'ml', 'metric') : plural(qty, 'cup');
    case 'clove': return plural(qty, 'clove');
    case 'can': return plural(qty, 'can');
    case 'slice': return plural(qty, 'slice');
    case 'bunch': return plural(qty, 'bunch', 'bunches');
    case 'pinch': return plural(qty, 'pinch', 'pinches');
    case 'piece': return fraction(qty);
  }
}

/** Finds cooking times in a step, in seconds, so cook mode can offer a timer for each. */
export function findTimers(step: string): { label: string; seconds: number }[] {
  const pattern = /(\d+(?:[.,]\d+)?)(?:\s*(?:-|–|to)\s*(\d+(?:[.,]\d+)?))?\s*-?\s*(hours?|hrs?|h|minutes?|mins?|min|seconds?|secs?)\b/gi;
  const found = new Map<number, string>();
  for (const match of step.matchAll(pattern)) {
    const value = parseFloat((match[1] ?? '').replace(',', '.'));
    const unit = match[3]!.toLowerCase()[0]!;
    const seconds = Math.round(value * (unit === 'h' ? 3600 : unit === 'm' ? 60 : 1));
    if (seconds >= 10 && seconds <= 12 * 3600) found.set(seconds, `${match[1]} ${unit === 'h' ? 'hr' : unit === 'm' ? 'min' : 'sec'}`);
  }
  return [...found].map(([seconds, label]) => ({ seconds, label }));
}
