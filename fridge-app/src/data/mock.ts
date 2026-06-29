import { effortFromMinutes, type Effort, type DishIconKey, type Cuisine } from '../lib/theme'
import type { Diet } from '../lib/goals'

export type Tier = 'tight' | 'moderate' | 'relaxed'

export const calendarStatus = {
  freeFromLabel: 'Free from 6:30 PM',
  nextEventLabel: 'Back-to-back until 6:30 — design review, 1:1, standup',
  timeBudgetMinutes: 25,
  tier: 'moderate' as Tier,
}

export const healthStatus = {
  recoveryPercent: 42,
  sleepHours: 5.6,
  strain: 14.2,
  source: 'WHOOP + Apple Health',
  note: 'Recovery is low today — kept tonight low-effort.',
}

export type PantryItem = { id: string; name: string; addedDaysAgo: number }

export const pantryItems: PantryItem[] = [
  { id: '1', name: 'Arborio rice', addedDaysAgo: 2 },
  { id: '2', name: 'Mushrooms', addedDaysAgo: 1 },
  { id: '3', name: 'Parmesan', addedDaysAgo: 5 },
  { id: '4', name: 'Spinach', addedDaysAgo: 1 },
  { id: '5', name: 'Eggs', addedDaysAgo: 3 },
  { id: '6', name: 'Chicken breast', addedDaysAgo: 0 },
  { id: '7', name: 'Garlic', addedDaysAgo: 6 },
  { id: '8', name: 'Lemon', addedDaysAgo: 2 },
]

export const suggestedAddChips = [
  'Onion', 'Bell pepper', 'Greek yogurt', 'Tortillas', 'Broccoli', 'Canned tomatoes',
]

export type Suggestion = {
  id: string
  title: string
  minutes: number
  calories: number
  costEstimate: number
  cuisine: Cuisine
  effort: Effort
  dishIcon: DishIconKey
  ingredients: string[]
  steps: string[]
  diet: Diet[]
  usesFromPantry: string[]
}

function make(opts: {
  id: string; title: string; minutes: number; calories: number; costEstimate: number
  cuisine: Cuisine; dishIcon: DishIconKey; ingredients: string[]; steps: string[]
  diet?: Diet[]; usesFromPantry?: string[]
}): Suggestion {
  return { ...opts, diet: opts.diet ?? [], usesFromPantry: opts.usesFromPantry ?? [], effort: effortFromMinutes(opts.minutes) }
}

export const recipePool: Suggestion[] = [
  make({
    id: 'it-1', title: 'Mushroom Parmesan Risotto', minutes: 20, calories: 540, costEstimate: 1.8,
    cuisine: 'Italian', dishIcon: 'soup', diet: ['vegetarian'],
    ingredients: ['Arborio rice', 'Mushrooms', 'Parmesan', 'Garlic', 'Vegetable stock', 'Butter'],
    usesFromPantry: ['Arborio rice', 'Mushrooms', 'Parmesan', 'Garlic'],
    steps: ['Sauté mushrooms and garlic in butter until golden, set aside.', 'Toast the rice 1 minute, then add warm stock a ladle at a time, stirring until absorbed.', 'After ~18 minutes the rice should be creamy — fold in the mushrooms and parmesan.', 'Rest 2 minutes off heat, then serve.'],
  }),
  make({
    id: 'it-2', title: 'Margherita Flatbread', minutes: 12, calories: 420, costEstimate: 2.1,
    cuisine: 'Italian', dishIcon: 'pizza', diet: ['vegetarian'],
    ingredients: ['Flatbread', 'Mozzarella', 'Tomato sauce', 'Basil', 'Olive oil'],
    steps: ['Spread tomato sauce on the flatbread.', 'Top with torn mozzarella.', 'Bake at 220°C for 8 minutes until bubbling.', 'Finish with fresh basil and a drizzle of olive oil.'],
  }),
  make({
    id: 'it-3', title: 'Caprese Salad Bowl', minutes: 10, calories: 310, costEstimate: 2.4,
    cuisine: 'Italian', dishIcon: 'salad', diet: ['vegetarian', 'keto'],
    ingredients: ['Tomatoes', 'Mozzarella', 'Basil', 'Olive oil', 'Balsamic glaze'],
    steps: ['Slice tomatoes and mozzarella.', 'Layer with basil leaves.', 'Drizzle with olive oil and balsamic glaze.'],
  }),
  make({
    id: 'it-4', title: 'Garlic Butter Spaghetti', minutes: 22, calories: 460, costEstimate: 1.5,
    cuisine: 'Italian', dishIcon: 'wheat', diet: ['vegetarian'], usesFromPantry: ['Garlic'],
    ingredients: ['Spaghetti', 'Garlic', 'Butter', 'Parmesan', 'Parsley'],
    steps: ['Boil spaghetti until al dente, reserve a cup of pasta water.', 'Melt butter, sauté garlic until fragrant.', 'Toss pasta in the garlic butter with a splash of pasta water.', 'Top with parmesan and parsley.'],
  }),
  make({
    id: 'mx-1', title: 'Chicken Tacos', minutes: 15, calories: 410, costEstimate: 2.8,
    cuisine: 'Mexican', dishIcon: 'drumstick', usesFromPantry: ['Chicken breast'],
    ingredients: ['Chicken breast', 'Corn tortillas', 'Onion', 'Cilantro', 'Lime', 'Salsa'],
    steps: ['Season and pan-sear the chicken until cooked through, then slice.', 'Warm the tortillas.', 'Fill with chicken, onion, and cilantro.', 'Finish with a squeeze of lime and salsa.'],
  }),
  make({
    id: 'mx-2', title: 'Veggie Burrito Bowl', minutes: 22, calories: 520, costEstimate: 2.2,
    cuisine: 'Mexican', dishIcon: 'soup', diet: ['vegetarian', 'vegan'],
    ingredients: ['Rice', 'Black beans', 'Corn', 'Bell pepper', 'Avocado', 'Salsa'],
    steps: ['Cook rice.', 'Warm black beans and corn together.', 'Layer rice, beans, corn, and diced bell pepper in a bowl.', 'Top with avocado and salsa.'],
  }),
  make({
    id: 'mx-3', title: 'Elote Street Corn Salad', minutes: 12, calories: 280, costEstimate: 1.9,
    cuisine: 'Mexican', dishIcon: 'salad', diet: ['vegetarian'],
    ingredients: ['Corn', 'Mayo', 'Cotija cheese', 'Lime', 'Chili powder', 'Cilantro'],
    steps: ['Char the corn in a hot pan until lightly blackened.', 'Toss with mayo, cotija, and chili powder.', 'Finish with lime juice and cilantro.'],
  }),
  make({
    id: 'in-1', title: 'Chickpea Coconut Curry', minutes: 25, calories: 480, costEstimate: 1.7,
    cuisine: 'Indian', dishIcon: 'soup', diet: ['vegetarian', 'vegan'],
    ingredients: ['Chickpeas', 'Coconut milk', 'Onion', 'Garlic', 'Curry powder', 'Tomato'],
    steps: ['Sauté onion and garlic until soft.', 'Add curry powder and tomato, cook 2 minutes.', 'Stir in chickpeas and coconut milk, simmer 15 minutes.', 'Serve with rice or flatbread.'],
  }),
  make({
    id: 'in-2', title: 'Butter Chicken & Rice', minutes: 35, calories: 610, costEstimate: 3.1,
    cuisine: 'Indian', dishIcon: 'drumstick',
    ingredients: ['Chicken thighs', 'Tomato', 'Butter', 'Cream', 'Garam masala', 'Rice'],
    steps: ['Sear the chicken thighs, set aside.', 'Build a tomato-butter sauce with garam masala.', 'Simmer the chicken in the sauce until cooked through, ~15 minutes.', 'Stir in cream and serve over rice.'],
  }),
  make({
    id: 'in-3', title: 'Cucumber Mint Raita Wrap', minutes: 10, calories: 320, costEstimate: 1.4,
    cuisine: 'Indian', dishIcon: 'sandwich', diet: ['vegetarian'],
    ingredients: ['Flatbread', 'Cucumber', 'Yogurt', 'Mint', 'Garlic'],
    steps: ['Mix yogurt with grated cucumber, mint, and a little garlic.', 'Spread onto the flatbread.', 'Roll up and slice in half.'],
  }),
  make({
    id: 'jp-1', title: 'Salmon Onigiri', minutes: 15, calories: 380, costEstimate: 3.5,
    cuisine: 'Japanese', dishIcon: 'fish',
    ingredients: ['Rice', 'Salmon', 'Nori', 'Rice vinegar', 'Sesame seeds'],
    steps: ['Cook rice and season lightly with rice vinegar.', 'Flake cooked or canned salmon through the rice.', 'Shape into triangles by hand.', 'Wrap a strip of nori around each and sprinkle with sesame.'],
  }),
  make({
    id: 'jp-2', title: 'Teriyaki Chicken Bowl', minutes: 22, calories: 540, costEstimate: 2.9,
    cuisine: 'Japanese', dishIcon: 'drumstick', usesFromPantry: ['Chicken breast'],
    ingredients: ['Chicken breast', 'Rice', 'Teriyaki sauce', 'Broccoli', 'Sesame seeds'],
    steps: ['Pan-sear the chicken until cooked through.', 'Add teriyaki sauce and reduce until glossy.', 'Steam the broccoli.', 'Serve chicken and broccoli over rice, sprinkle with sesame seeds.'],
  }),
  make({
    id: 'jp-3', title: 'Miso Soup & Soft Egg', minutes: 12, calories: 260, costEstimate: 1.3,
    cuisine: 'Japanese', dishIcon: 'egg', diet: ['vegetarian'], usesFromPantry: ['Eggs'],
    ingredients: ['Miso paste', 'Tofu', 'Eggs', 'Scallion', 'Dashi stock'],
    steps: ['Bring dashi stock to a gentle simmer.', 'Whisk in miso paste off heat (don’t boil it).', 'Add cubed tofu and a soft-cooked egg.', 'Garnish with scallion.'],
  }),
  make({
    id: 'me-1', title: 'Garlic Lemon Chicken & Spinach', minutes: 25, calories: 480, costEstimate: 3.6,
    cuisine: 'Mediterranean', dishIcon: 'citrus', diet: ['keto'],
    ingredients: ['Chicken breast', 'Spinach', 'Garlic', 'Lemon', 'Olive oil'],
    usesFromPantry: ['Chicken breast', 'Spinach', 'Garlic', 'Lemon'],
    steps: ['Sear the chicken in olive oil until golden, then cook through.', 'Add garlic and lemon juice to the pan.', 'Wilt in the spinach.', 'Spoon the pan sauce over the chicken to serve.'],
  }),
  make({
    id: 'me-2', title: 'Spinach & Egg Shakshuka', minutes: 15, calories: 390, costEstimate: 1.2,
    cuisine: 'Mediterranean', dishIcon: 'egg', diet: ['vegetarian', 'keto'],
    ingredients: ['Eggs', 'Spinach', 'Garlic', 'Tomato', 'Cumin'],
    usesFromPantry: ['Eggs', 'Spinach', 'Garlic'],
    steps: ['Sauté garlic, then simmer down the tomato with cumin.', 'Wilt in the spinach.', 'Make wells in the sauce and crack in the eggs.', 'Cover and cook until the eggs are just set.'],
  }),
  make({
    id: 'me-3', title: 'Greek Salad with Feta', minutes: 10, calories: 340, costEstimate: 2.6,
    cuisine: 'Mediterranean', dishIcon: 'salad', diet: ['vegetarian', 'keto'],
    ingredients: ['Cucumber', 'Tomato', 'Feta', 'Olives', 'Red onion', 'Olive oil'],
    steps: ['Chop cucumber, tomato, and red onion.', 'Toss with olives and a generous slab of feta.', 'Dress with olive oil.'],
  }),
  make({
    id: 'me-4', title: 'Falafel Wrap', minutes: 20, calories: 470, costEstimate: 2.0,
    cuisine: 'Mediterranean', dishIcon: 'sandwich', diet: ['vegetarian', 'vegan'],
    ingredients: ['Falafel', 'Flatbread', 'Hummus', 'Cucumber', 'Tomato', 'Tahini'],
    steps: ['Warm or fry the falafel until crisp.', 'Spread hummus on the flatbread.', 'Add falafel, cucumber, and tomato.', 'Drizzle with tahini and wrap.'],
  }),
  make({
    id: 'us-1', title: 'Classic Grilled Cheeseburger', minutes: 20, calories: 600, costEstimate: 3.2,
    cuisine: 'American', dishIcon: 'beef',
    ingredients: ['Beef patty', 'Cheddar', 'Burger bun', 'Lettuce', 'Tomato', 'Pickles'],
    steps: ['Season and grill the patty to your liking.', 'Melt cheddar over the patty in the last minute.', 'Toast the bun.', 'Build with lettuce, tomato, and pickles.'],
  }),
  make({
    id: 'us-2', title: 'Stovetop Mac & Cheese', minutes: 28, calories: 580, costEstimate: 2.1,
    cuisine: 'American', dishIcon: 'wheat', diet: ['vegetarian'],
    ingredients: ['Macaroni', 'Cheddar', 'Milk', 'Butter', 'Flour'],
    steps: ['Boil the macaroni until al dente.', 'Make a roux with butter and flour, whisk in milk.', 'Stir in cheddar until smooth.', 'Fold in the macaroni.'],
  }),
  make({
    id: 'us-3', title: 'Grilled Cheese & Tomato Soup', minutes: 14, calories: 430, costEstimate: 1.8,
    cuisine: 'American', dishIcon: 'sandwich', diet: ['vegetarian'],
    ingredients: ['Bread', 'Cheddar', 'Butter', 'Canned tomatoes', 'Basil'],
    steps: ['Butter the bread and griddle with cheddar until golden on both sides.', 'Simmer canned tomatoes with basil and blend smooth.', 'Serve the sandwich alongside the soup.'],
  }),
]

function findRecipe(id: string): Suggestion {
  const r = recipePool.find((r) => r.id === id)
  if (!r) throw new Error(`Unknown recipe id: ${id}`)
  return r
}

export const mainSuggestion: Suggestion = findRecipe('it-1')

export const suggestionReason =
  "Free after 6:30 • recovery is low so this stays under 20 min • uses rice, mushrooms & parmesan you already have • $4 under today's dinner budget"

export const alternateSuggestions: Suggestion[] = [findRecipe('me-1'), findRecipe('me-2')]

export function compatibleWithDiet(s: Suggestion, diet: Diet): boolean {
  return diet === 'none' || s.diet.includes(diet)
}

/** Tonight's main + 2 alternates, filtered by diet. Falls back to the default trio when the
 * selected diet has too few matches, since a real recommendation engine would broaden the
 * search rather than show nothing — same idea, simplified for mock data. */
export function pickTonightSuggestions(diet: Diet): { main: Suggestion; alternates: Suggestion[] } {
  const pool = recipePool.filter((s) => compatibleWithDiet(s, diet))
  if (pool.length < 3) return { main: mainSuggestion, alternates: alternateSuggestions }
  const [main, ...rest] = pool
  return { main, alternates: rest.slice(0, 2) }
}

export function reasonFor(s: Suggestion, diet: Diet): string {
  const dietPart = diet === 'none' ? '' : ` • fits your ${diet} diet`
  const pantryPart = s.usesFromPantry.length ? ` • uses ${s.usesFromPantry.slice(0, 3).join(', ')} you already have` : ''
  return `Free after 6:30 • ${s.minutes} min, ${s.calories} cal${dietPart}${pantryPart}`
}

export type BudgetItem = { id: string; name: string; price: number; section: string; checked: boolean }

export const budget = {
  weeklyBudget: 120,
  spent: 76.4,
}

export const budgetItems: BudgetItem[] = [
  { id: '1', name: 'Arborio rice (refill)', price: 3.49, section: 'Pantry', checked: false },
  { id: '2', name: 'Parmesan wedge', price: 5.99, section: 'Dairy', checked: false },
  { id: '3', name: 'Chicken thighs', price: 7.25, section: 'Meat', checked: true },
  { id: '4', name: 'Greek yogurt', price: 4.49, section: 'Dairy', checked: false },
  { id: '5', name: 'Bell peppers (3)', price: 3.99, section: 'Produce', checked: false },
  { id: '6', name: 'Canned tomatoes', price: 1.89, section: 'Pantry', checked: true },
]
