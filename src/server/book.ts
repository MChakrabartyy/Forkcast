import data from '../../data/recipes.json' with { type: 'json' };
import type { Recipe } from '../domain/types.ts';

export const recipes = data as unknown as Recipe[];
export const recipesById = new Map(recipes.map(recipe => [recipe.id, recipe]));
