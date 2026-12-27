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

const meatWords = /\b(chicken|beef|pork|bacon|ham|lamb|veal|turkey|sausage|chorizo|duck|meat|rabbit|venison|lard)\b/i;

/** Allergens and food groups in the ingredient lines. "Flour, eggs and milk" on one line counts all three. */
export function contents(lines: Line[]): string[] {
  const foods = lines.flatMap(line => [line.item, ...line.raw.split(/[,;/&+()]|\b(?:and|or|with)\b/i).map(part => findIngredient(part)?.id ?? null)]);
  const flags = new Set(foods.flatMap(id => ingredient(id)?.flags ?? []).filter(flag => flag !== 'staple'));
  if (lines.some(line => meatWords.test(line.raw))) flags.add('meat');
  return [...flags].sort();
}

const tidy = (lines: string[]) => lines.map(line => line.replace(/\s+/g, ' ').trim()).filter(Boolean);

export function toRecipe(draft: Draft): Recipe {
  const lines = tidy(draft.ingredients).map(parseLine);
  return {
    id: draft.id, title: draft.title, note: '', author: null, course: draft.course, cuisine: null, minutes: draft.minutes, roughTime: false,
    serves: draft.serves, photo: false, lines, steps: tidy(draft.steps), contains: contents(lines), known: lines.every(line => line.item),
    own: true, source: draft.source,
  };
}

export const toDraft = ({ id, title, course, minutes, serves, lines, steps, source }: Recipe): Draft =>
  ({ id, title, course, minutes, serves, ingredients: lines.map(line => line.raw), steps, source: source ?? null });

/** Splits pasted text into lines, without the bullets and step numbers other sites put in front. */
export const splitLines = (text: string): string[] =>
  text.split('\n').map(line => line.replace(/^\s*(?:[-*•▢☐]|\d+[.)](?=\s)|step \d+[:.]?)\s*/i, '').trim()).filter(Boolean);
