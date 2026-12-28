import { findIngredient, ingredient } from '../domain/catalogue.ts';
import type { Day } from '../domain/dates.ts';
import { toRecipe, type Draft } from '../domain/own.ts';
import { suggestUseBy } from '../domain/shelf.ts';
import type { PantryItem, Place, Preferences } from '../domain/types.ts';
import type { Snapshot } from '../server/kitchens.ts';

export interface FoodInput { id: string; name: string; /** null means we know that we don't know it, so don't guess from the name. */ ingredientId?: string | null; place?: Place; amount?: string | null; useBy?: Day | null }

export type Action =
  | { type: 'addFood'; foods: FoodInput[] }
  | { type: 'editFood'; id: string; change: Partial<Pick<PantryItem, 'name' | 'place' | 'amount' | 'useBy'>> }
  | { type: 'removeFood'; id: string; outcome: 'used' | 'tossed' | null }
  | { type: 'plan'; day: Day; recipeId: string; serves?: number }
  | { type: 'unplan'; day: Day }
  | { type: 'cooked'; id: string; recipeId: string; title: string; finished: string[]; leftovers: { id: string; portions: number } | null }
  | { type: 'addGrocery'; id: string; name: string }
  | { type: 'tick'; id: string; got: boolean }
  | { type: 'removeGrocery'; id: string }
  | { type: 'putAway' }
  | { type: 'save'; recipeId: string; saved: boolean }
  | { type: 'keepRecipe'; draft: Draft }
  | { type: 'dropRecipe'; id: string }
  | { type: 'kitchen'; name?: string; preferences?: Partial<Preferences> };

export interface Sent { method: string; path: string; body?: unknown }

export function toRequest(action: Action): Sent {
  switch (action.type) {
    case 'addFood': return { method: 'POST', path: '/kitchen/foods', body: { foods: action.foods } };
    case 'editFood': return { method: 'PATCH', path: `/kitchen/foods/${action.id}`, body: action.change };
    case 'removeFood': return { method: 'DELETE', path: `/kitchen/foods/${action.id}${action.outcome ? `?outcome=${action.outcome}` : ''}` };
    case 'plan': return { method: 'PUT', path: `/kitchen/plan/${action.day}`, body: { recipeId: action.recipeId, serves: action.serves } };
    case 'unplan': return { method: 'DELETE', path: `/kitchen/plan/${action.day}` };
    case 'cooked': return { method: 'POST', path: '/kitchen/cooked', body: { id: action.id, recipeId: action.recipeId, finished: action.finished, leftovers: action.leftovers } };
    case 'addGrocery': return { method: 'POST', path: '/kitchen/groceries', body: { id: action.id, name: action.name } };
    case 'tick': return { method: 'PATCH', path: `/kitchen/groceries/${action.id}`, body: { got: action.got } };
    case 'removeGrocery': return { method: 'DELETE', path: `/kitchen/groceries/${action.id}` };
    case 'putAway': return { method: 'POST', path: '/kitchen/groceries/put-away' };
    case 'save': return { method: action.saved ? 'PUT' : 'DELETE', path: `/kitchen/saved/${action.recipeId}` };
    case 'keepRecipe': {
      const { id, ...body } = action.draft;
      return { method: 'PUT', path: `/kitchen/recipes/${id}`, body };
    }
    case 'dropRecipe': return { method: 'DELETE', path: `/kitchen/recipes/${action.id}` };
    case 'kitchen': return { method: 'PATCH', path: '/kitchen', body: { name: action.name, preferences: action.preferences } };
  }
}

function toItem(food: FoodInput, today: Day): PantryItem {
  const known = food.ingredientId === undefined ? findIngredient(food.name) : ingredient(food.ingredientId);
  const place = food.place ?? known?.home ?? 'fridge';
  return {
    id: food.id, name: food.name, ingredientId: known?.id ?? null, place, amount: food.amount ?? null, addedOn: today,
    useBy: food.useBy === undefined ? suggestUseBy(known?.id ?? null, place, today) : food.useBy,
  };
}

const byDay = (items: PantryItem[]) => [...items].sort((a, b) => (a.useBy ?? '9').localeCompare(b.useBy ?? '9') || a.name.localeCompare(b.name));

/** What the kitchen looks like once this goes through. The server has the last word, including on the shopping list. */
export function apply(state: Snapshot, action: Action, today: Day): Snapshot {
  switch (action.type) {
    case 'addFood': {
      const fresh = action.foods.filter(food => !state.pantry.some(item => item.id === food.id));
      return { ...state, pantry: byDay([...state.pantry, ...fresh.map(food => toItem(food, today))]) };
    }
    case 'editFood': return {
      ...state,
      pantry: byDay(state.pantry.map(item => {
        if (item.id !== action.id) return item;
        const moved = action.change.place && action.change.place !== item.place && action.change.useBy === undefined;
        return { ...item, ...action.change, ...(moved && { useBy: suggestUseBy(item.ingredientId, action.change.place!, today) }) };
      })),
    };
    case 'removeFood': return {
      ...state, pantry: state.pantry.filter(item => item.id !== action.id),
      tally: action.outcome ? { ...state.tally, [action.outcome]: state.tally[action.outcome] + 1 } : state.tally,
    };
    case 'plan': {
      const meal = { day: action.day, recipeId: action.recipeId, serves: action.serves ?? state.preferences.serves, cooked: false };
      return { ...state, plan: [...state.plan.filter(entry => entry.day !== action.day), meal].sort((a, b) => a.day.localeCompare(b.day)) };
    }
    case 'unplan': return { ...state, plan: state.plan.filter(meal => meal.day !== action.day) };
    case 'cooked': {
      const kept = state.pantry.filter(item => !action.finished.includes(item.id));
      const extra = action.leftovers ? [toItem({
        id: action.leftovers.id, name: action.title, ingredientId: 'leftovers', place: 'fridge',
        amount: action.leftovers.portions === 1 ? '1 portion' : `${action.leftovers.portions} portions`,
      }, today)] : [];
      return {
        ...state, pantry: byDay([...kept, ...extra]), cooked: [{ recipeId: action.recipeId, day: today }, ...state.cooked],
        plan: state.plan.map(meal => meal.day === today && meal.recipeId === action.recipeId ? { ...meal, cooked: true } : meal),
        tally: { ...state.tally, used: state.tally.used + state.pantry.length - kept.length },
      };
    }
    case 'addGrocery': return state.groceries.some(item => item.id === action.id) ? state : {
      ...state, groceries: [...state.groceries, { id: action.id, name: action.name, ingredientId: findIngredient(action.name)?.id ?? null, amount: null, got: false }],
    };
    case 'tick': return { ...state, groceries: state.groceries.map(item => item.id === action.id ? { ...item, got: action.got } : item) };
    case 'removeGrocery': return { ...state, groceries: state.groceries.filter(item => item.id !== action.id) };
    case 'putAway': return {
      ...state, groceries: state.groceries.filter(item => !item.got),
      pantry: byDay([...state.pantry, ...state.groceries.filter(item => item.got).map(item => toItem({ id: item.id, name: item.name, ingredientId: item.ingredientId ?? undefined }, today))]),
    };
    case 'save': return { ...state, saved: action.saved ? [...new Set([...state.saved, action.recipeId])] : state.saved.filter(id => id !== action.recipeId) };
    case 'keepRecipe': {
      const recipe = toRecipe(action.draft);
      return { ...state, own: state.own.some(entry => entry.id === recipe.id) ? state.own.map(entry => entry.id === recipe.id ? recipe : entry) : [recipe, ...state.own] };
    }
    case 'dropRecipe': return {
      ...state, own: state.own.filter(recipe => recipe.id !== action.id), saved: state.saved.filter(id => id !== action.id),
      plan: state.plan.filter(meal => meal.recipeId !== action.id), cooked: state.cooked.filter(meal => meal.recipeId !== action.id),
    };
    case 'kitchen': return {
      ...state, kitchen: { ...state.kitchen, name: action.name ?? state.kitchen.name }, preferences: { ...state.preferences, ...action.preferences },
    };
  }
}
