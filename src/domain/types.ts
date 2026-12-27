export type Place = 'fridge' | 'freezer' | 'cupboard';
export type Aisle = 'produce' | 'bakery' | 'meat' | 'dairy' | 'dry' | 'cans' | 'sauces' | 'spices' | 'frozen' | 'other';

export interface Ingredient {
  id: string;
  name: string;
  aisle: Aisle;
  home: Place;
  /** Storage life in days, [shortest, longest], for each place that suits the food. */
  keeps: Partial<Record<Place, [number, number]>>;
  /** The FoodKeeper row the storage life came from, 'Rusk' for our own estimate, or null when it doesn't spoil. */
  source: string | null;
  flags: string[];
  aliases: string[];
}

export interface Line {
  raw: string;
  /** What is left of the line once a leading quantity is taken off, so the quantity can be scaled. */
  rest: string;
  qty: number | null;
  unit: Unit | null;
  item: string | null;
  optional: boolean;
}

export type Unit = 'g' | 'ml' | 'tsp' | 'tbsp' | 'cup' | 'clove' | 'can' | 'slice' | 'bunch' | 'pinch' | 'piece';
export type Course = 'dinner' | 'soup' | 'light' | 'breakfast' | 'side' | 'sweet';

export interface Recipe {
  id: string;
  title: string;
  note: string;
  author: string | null;
  course: Course;
  cuisine: string | null;
  minutes: number | null;
  /** The author gave no time, so this one is our estimate. */
  roughTime: boolean;
  serves: number | null;
  photo: boolean;
  lines: Line[];
  steps: string[];
  /** Allergens and food groups found in the ingredient lines. */
  contains: string[];
  /** True when every line was recognised, so `contains` can be relied on. */
  known: boolean;
  /** Added by a kitchen, and only shown there. */
  own?: boolean;
  /** The page an own recipe was copied from. */
  source?: string | null;
}

export interface PantryItem {
  id: string;
  ingredientId: string | null;
  name: string;
  place: Place;
  amount: string | null;
  useBy: string | null;
  addedOn: string;
}

export interface Preferences {
  serves: number;
  diet: 'anything' | 'pescatarian' | 'vegetarian' | 'vegan';
  avoid: string[];
  maxMinutes: number | null;
  units: 'us' | 'metric';
}

export interface PlannedMeal {
  day: string;
  recipeId: string;
  serves: number;
  cooked: boolean;
}

export interface GroceryItem {
  id: string;
  ingredientId: string | null;
  name: string;
  amount: string | null;
  got: boolean;
}

export const defaultPreferences: Preferences = { serves: 2, diet: 'anything', avoid: [], maxMinutes: null, units: 'us' };
