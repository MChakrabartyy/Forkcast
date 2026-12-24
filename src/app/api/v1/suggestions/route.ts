import { randomUUID } from 'node:crypto';
import { findIngredient } from '@/domain/catalogue';
import { rank, reason } from '@/domain/rank';
import { suggestUseBy } from '@/domain/shelf';
import { defaultPreferences } from '@/domain/types';
import { recipes } from '@/server/book';
import { body, json, open } from '@/server/http';
import { suggest } from '@/server/schemas';

export const POST = open(async ({ request, today }) => {
  const input = await body(request, suggest);
  const pantry = input.foods.map(food => {
    const known = findIngredient(food.name);
    return {
      id: randomUUID(), name: food.name, ingredientId: known?.id ?? null, place: known?.home ?? 'fridge', amount: null, addedOn: today,
      useBy: food.useBy === undefined ? suggestUseBy(known?.id ?? null, known?.home ?? 'fridge', today) : food.useBy,
    };
  });
  const results = rank(recipes, { pantry, today, preferences: { ...defaultPreferences, ...input.preferences }, courses: input.courses });
  return json({
    unknown: pantry.filter(item => !item.ingredientId).map(item => item.name),
    suggestions: results.slice(0, input.limit).map(result => ({
      recipe: { id: result.recipe.id, title: result.recipe.title, minutes: result.recipe.minutes, serves: result.recipe.serves },
      reason: reason(result, today), uses: result.uses.map(item => ({ name: item.name, useBy: item.useBy })), missing: result.missing,
    })),
  }, { headers: { 'Access-Control-Allow-Origin': '*' } });
});

export const OPTIONS = () => new Response(null, {
  status: 204,
  headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'content-type, x-rusk-day' },
});
