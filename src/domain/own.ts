import { findIngredient, ingredient } from './catalogue.ts';
import { parseLine } from './parse.ts';
import type { Course, Line, Recipe } from './types.ts';

/** A recipe as the cook typed it. */
export interface Draft {
  id: string;
  title: string;
  course: Course;
  minutes: number | null;
  serves: number | null;
  ingredients: string[];
  steps: string[];
  /** The page it was copied from. */
  source: string | null;
}

/** How many recipes of its own a kitchen can hold, and how many characters they can add up to. */
export const room = { recipes: 100, text: 300_000 };

/** Says why another recipe doesn't fit, or returns null. The server has the last word, so this stops a little early. */
export function noRoom(own: Recipe[], next: Draft): string | null {
  const others = own.filter(recipe => recipe.id !== next.id).map(toDraft);
  if (others.length >= room.recipes) return `Your kitchen holds up to ${room.recipes} recipes of its own. Delete one first.`;
  return JSON.stringify([...others, next]).length > room.text * 0.95 ? 'Your own recipes take up all the room there is. Delete one first.' : null;
}

const meatWords = /\b(chicken|beef|pork|bacon|ham|lamb|veal|turkey|sausage|chorizo|duck|meat|rabbit|venison|lard)\b/i;

function flagsIn(line: Line): string[] {
  const foods = [line.item, ...line.raw.split(/[,;/&+()]|\b(?:and|or|with)\b/i).map(part => findIngredient(part)?.id ?? null)];
  const flags = foods.flatMap(id => ingredient(id)?.flags ?? []).filter(flag => flag !== 'staple');
  return meatWords.test(line.raw) ? [...flags, 'meat'] : flags;
}

/** Allergens and food groups in the ingredient lines. "Flour, eggs and milk" on one line counts all three. */
export const contents = (lines: Line[]): string[] => [...new Set(lines.flatMap(flagsIn))].sort();

/** Lines read before. A kitchen's own recipes are read again on every request, and the words rarely change. */
const read = new Map<string, { line: Line; flags: string[] }>();
const readMost = 5000;

function readLine(text: string): { line: Line; flags: string[] } {
  const known = read.get(text);
  if (known) return known;
  const line = parseLine(text);
  const entry = { line, flags: flagsIn(line) };
  if (read.size >= readMost) read.delete(read.keys().next().value!);
  read.set(text, entry);
  return entry;
}

const tidy = (lines: string[]) => lines.map(line => line.replace(/\s+/g, ' ').trim()).filter(Boolean);

export function toRecipe(draft: Draft): Recipe {
  const found = tidy(draft.ingredients).map(readLine);
  const lines = found.map(entry => entry.line);
  return {
    id: draft.id, title: draft.title, note: '', author: null, course: draft.course, cuisine: null, minutes: draft.minutes, roughTime: false,
    serves: draft.serves, photo: false, lines, steps: tidy(draft.steps), contains: [...new Set(found.flatMap(entry => entry.flags))].sort(), known: lines.every(line => line.item),
    own: true, source: draft.source,
  };
}

export const toDraft = ({ id, title, course, minutes, serves, lines, steps, source }: Recipe): Draft =>
  ({ id, title, course, minutes, serves, ingredients: lines.map(line => line.raw), steps, source: source ?? null });

/** Splits pasted text into lines, without the bullets and step numbers other sites put in front. */
export const splitLines = (text: string): string[] =>
  text.split('\n').map(line => line.replace(/^\s*(?:[-*•▢☐]|\d+[.)](?=\s)|step \d+[:.]?)\s*/i, '').trim()).filter(Boolean);
