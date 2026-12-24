import { validBarcode } from './barcode.cjs';

export const ingredients = {
  arugula: { name: 'Arugula', group: 'Produce', icon: 'leaf-outline', color: 'herb' },
  basil: { name: 'Basil', group: 'Produce', icon: 'leaf-outline', color: 'herb' },
  cabbage: { name: 'Cabbage', group: 'Produce', icon: 'leaf-outline', color: 'herb' },
  garlic: { name: 'Garlic', group: 'Produce', icon: 'nutrition-outline', color: 'grain' },
  lemon: { name: 'Lemon', group: 'Produce', icon: 'nutrition-outline', color: 'citrus' },
  mushrooms: { name: 'Mushrooms', group: 'Produce', icon: 'leaf-outline', color: 'grain' },
  scallions: { name: 'Scallions', group: 'Produce', icon: 'leaf-outline', color: 'herb' },
  tomatoes: { name: 'Tomatoes', group: 'Produce', icon: 'nutrition-outline', color: 'tomato' },
  eggs: { name: 'Eggs', group: 'Fridge', icon: 'egg-outline', color: 'grain' },
  hardCheese: { name: 'Vegetarian hard cheese', group: 'Fridge', icon: 'cube-outline', color: 'citrus' },
  mozzarella: { name: 'Vegetarian mozzarella', group: 'Fridge', icon: 'cube-outline', color: 'grain' },
  chickpeas: { name: 'Chickpeas', group: 'Cupboard', icon: 'archive-outline', color: 'grain' },
  miso: { name: 'Miso', group: 'Cupboard', icon: 'archive-outline', color: 'tomato' },
  pasta: { name: 'Pasta', group: 'Cupboard', icon: 'archive-outline', color: 'citrus' },
  rice: { name: 'Arborio rice', group: 'Cupboard', icon: 'archive-outline', color: 'grain' },
  riceNoodles: { name: 'Rice noodles', group: 'Cupboard', icon: 'archive-outline', color: 'grain' },
  sourdough: { name: 'Sourdough', group: 'Cupboard', icon: 'pizza-outline', color: 'grain' },
  stock: { name: 'Vegetable stock', group: 'Cupboard', icon: 'water-outline', color: 'citrus' },
  tuna: { name: 'Canned tuna', group: 'Cupboard', icon: 'fish-outline', color: 'herb' },
  whiteBeans: { name: 'White beans', group: 'Cupboard', icon: 'archive-outline', color: 'grain' },
  oliveOil: { name: 'Olive oil', group: 'Basics', icon: 'water-outline', color: 'citrus' },
  pepper: { name: 'Black pepper', group: 'Basics', icon: 'flask-outline', color: 'herb' },
  salt: { name: 'Salt', group: 'Basics', icon: 'flask-outline', color: 'grain' },
  sesameOil: { name: 'Sesame oil', group: 'Basics', icon: 'water-outline', color: 'citrus' },
  soySauce: { name: 'Soy sauce', group: 'Basics', icon: 'water-outline', color: 'tomato' },
};

function part(id, amount, unit, cents) {
  return { id, amount, unit, cents };
}

export const recipes = [
  {
    id: 'lemony-chickpea-toast',
    name: 'Lemony chickpea toast',
    description: 'Roughly mashed chickpeas, sharp lemon and a handful of greens on crisp sourdough.',
    cuisine: 'Mediterranean',
    method: 'One bowl',
    minutes: 12,
    effort: 'easy',
    diet: 'vegan',
    icon: 'pizza-outline',
    color: 'citrus',
    ingredients: [part('sourdough', 2, 'slice', 80), part('chickpeas', 0.5, 'cup', 58), part('lemon', 0.5, '', 35), part('arugula', 0.5, 'cup', 77), part('oliveOil', 1, 'tbsp', 12), part('salt', 1, 'pinch', 2), part('pepper', 1, 'pinch', 2)],
    steps: [
      { title: 'Toast the sourdough', detail: 'Toast the bread until both sides are golden. Drain and rinse the chickpeas while it toasts.', minutes: 3 },
      { title: 'Mash the chickpeas', detail: 'Crush most of the chickpeas with a fork. Stir in the olive oil, lemon juice, salt and black pepper. Leave a few chickpeas whole for texture.', minutes: 5 },
      { title: 'Pile it on', detail: 'Spoon the chickpeas over the warm toast, top with arugula and finish with a squeeze of lemon.', minutes: 4 },
    ],
  },
  {
    id: 'tomato-egg-skillet',
    name: 'Tomato and egg skillet',
    description: 'Eggs set into a quick tomato sauce with torn basil and toast for the last spoonful.',
    cuisine: 'Mediterranean',
    method: 'One pan',
    minutes: 22,
    effort: 'easy',
    diet: 'vegetarian',
    icon: 'egg-outline',
    color: 'tomato',
    ingredients: [part('tomatoes', 1, 'cup', 95), part('eggs', 2, '', 100), part('sourdough', 1, 'slice', 40), part('basil', 4, 'leaf', 45), part('garlic', 1, 'clove', 10), part('oliveOil', 1, 'tbsp', 12), part('salt', 1, 'pinch', 2)],
    steps: [
      { title: 'Start the sauce', detail: 'Chop the tomatoes and slice the garlic. Heat oil in a skillet, stir in the garlic, and add the tomatoes and salt.', minutes: 5 },
      { title: 'Reduce the tomatoes', detail: 'Let the tomatoes bubble gently and break them up with a spoon until the sauce is thick enough to hold a well.', minutes: 8 },
      { title: 'Set the eggs', detail: 'Make a well for each egg. Crack the eggs into the wells and cover the pan. Cook until the whites and yolks are firm.', minutes: 7 },
      { title: 'Finish with basil', detail: 'Tear fresh basil over the skillet. Serve with toasted sourdough.', minutes: 2 },
    ],
  },
  {
    id: 'caprese-bowl',
    name: 'Caprese salad bowl',
    description: 'Juicy tomatoes, torn mozzarella and sourdough soak up a simple basil dressing.',
    cuisine: 'Italian',
    method: 'No cooking',
    minutes: 10,
    effort: 'easy',
    diet: 'vegetarian',
    icon: 'leaf-outline',
    color: 'herb',
    ingredients: [part('tomatoes', 1, 'cup', 95), part('arugula', 0.5, 'cup', 77), part('sourdough', 1, 'slice', 40), part('mozzarella', 2, 'oz', 150), part('basil', 4, 'leaf', 45), part('oliveOil', 1, 'tbsp', 12), part('salt', 1, 'pinch', 2), part('pepper', 1, 'pinch', 2)],
    steps: [
      { title: 'Let the tomatoes settle', detail: 'Slice the tomatoes, sprinkle with salt and let the juice collect in the bowl.', minutes: 3 },
      { title: 'Tear the bread and cheese', detail: 'Tear the sourdough, mozzarella and basil into bites while the tomatoes sit.', minutes: 4 },
      { title: 'Toss and serve', detail: 'Add the arugula, olive oil and pepper. Toss gently so the bread picks up a little tomato juice.', minutes: 3 },
    ],
  },
  {
    id: 'sesame-miso-noodles',
    name: 'Sesame miso noodles',
    description: 'Glossy rice noodles tossed in miso and sesame oil, with cabbage and scallions for crunch.',
    cuisine: 'Japanese-inspired',
    method: 'One pot',
    minutes: 18,
    effort: 'easy',
    diet: 'vegan',
    icon: 'restaurant-outline',
    color: 'tomato',
    ingredients: [part('riceNoodles', 3, 'oz', 105), part('cabbage', 0.5, 'cup', 48), part('scallions', 1, '', 25), part('miso', 1, 'tbsp', 54), part('soySauce', 1, 'tbsp', 12), part('sesameOil', 1, 'tsp', 19)],
    steps: [
      { title: 'Get the water going', detail: 'Boil water for the noodles. Thinly slice the cabbage and scallions.', minutes: 6 },
      { title: 'Make the dressing', detail: 'Stir together miso, soy sauce and sesame oil. Loosen with a spoonful of hot water.', minutes: 3 },
      { title: 'Toss the noodles', detail: 'Cook the noodles as directed on the package, then drain. Toss with the dressing, cabbage and scallions while warm.', minutes: 9 },
    ],
  },
  {
    id: 'white-bean-soup',
    name: 'Tomato and white bean soup',
    description: 'Tomatoes and creamy white beans simmered with garlic, with sourdough on the side.',
    cuisine: 'Italian',
    method: 'One pot',
    minutes: 28,
    effort: 'easy',
    diet: 'vegan',
    icon: 'flame-outline',
    color: 'tomato',
    ingredients: [part('tomatoes', 1, 'cup', 95), part('whiteBeans', 0.75, 'cup', 86), part('garlic', 1, 'clove', 10), part('stock', 1, 'cup', 98), part('sourdough', 1, 'slice', 40), part('oliveOil', 1, 'tbsp', 12), part('pepper', 1, 'pinch', 2)],
    steps: [
      { title: 'Soften the garlic', detail: 'Slice the garlic and chop the tomatoes. Warm olive oil in a pot and cook the garlic until fragrant.', minutes: 5 },
      { title: 'Simmer the soup', detail: 'Add the tomatoes and stock. Add rinsed white beans and simmer gently until the tomatoes soften.', minutes: 18 },
      { title: 'Finish and serve', detail: 'Mash a few beans into the soup to thicken it. Add black pepper and serve with sourdough.', minutes: 5 },
    ],
  },
  {
    id: 'mushroom-risotto',
    name: 'Mushroom risotto',
    description: 'Browned mushrooms, creamy Arborio rice and a little hard cheese.',
    cuisine: 'Italian',
    method: 'Stovetop',
    minutes: 35,
    effort: 'hands-on',
    diet: 'vegetarian',
    icon: 'flame-outline',
    color: 'grain',
    ingredients: [part('rice', 0.5, 'cup', 58), part('mushrooms', 4, 'oz', 130), part('stock', 2, 'cup', 196), part('hardCheese', 1, 'oz', 90), part('garlic', 1, 'clove', 10), part('oliveOil', 1, 'tbsp', 12), part('pepper', 1, 'pinch', 2)],
    steps: [
      { title: 'Brown the mushrooms', detail: 'Warm the stock in a saucepan. Slice the mushrooms and brown them in a wide pan with half the olive oil, then move them to a plate.', minutes: 8 },
      { title: 'Stir in the warm stock', detail: 'Soften the garlic in the remaining oil, add the rice and stir for a minute. Add stock a ladle at a time, stirring as the rice absorbs it.', minutes: 22 },
      { title: 'Fold in the mushrooms', detail: 'When the rice is tender, remove the pan from the heat. Fold in the mushrooms, grated hard cheese and pepper. Loosen with a little stock if needed.', minutes: 5 },
    ],
  },
  {
    id: 'lemon-tuna-pasta',
    name: 'Lemon tuna pasta',
    description: 'Flaked tuna, peppery greens and warm pasta in a quick lemon dressing.',
    cuisine: 'Mediterranean',
    method: 'One pot',
    minutes: 23,
    effort: 'hands-on',
    diet: 'fish',
    icon: 'fish-outline',
    color: 'herb',
    ingredients: [part('pasta', 3, 'oz', 48), part('tuna', 0.5, 'can', 102), part('lemon', 0.5, '', 35), part('arugula', 0.5, 'cup', 77), part('oliveOil', 1, 'tbsp', 12), part('pepper', 1, 'pinch', 2)],
    steps: [
      { title: 'Boil the pasta', detail: 'Cook pasta in a pot of boiling water according to the package. Keep a splash of the cooking water before draining.', minutes: 15 },
      { title: 'Make the lemon dressing', detail: 'Flake the tuna with a fork. Stir lemon juice, olive oil and pepper together in a large bowl.', minutes: 4 },
      { title: 'Toss everything together', detail: 'Toss warm pasta with the dressing, tuna and arugula. Add the reserved cooking water a little at a time if needed.', minutes: 4 },
    ],
  },
];

export const preferencesOptions = {
  minutes: [10, 15, 25, 40],
  budget: [0, 400, 800, 1400],
  effort: ['easy', 'any'],
  diet: ['any', 'vegetarian', 'vegan'],
  servings: [1, 2, 3, 4],
};

const starterPantry = ['sourdough', 'chickpeas', 'oliveOil', 'salt', 'pepper', 'tomatoes', 'garlic'];

export function initialKitchen() {
  return {
    pantry: [...starterPantry],
    checked: {},
    plan: {},
    planChecked: [],
    products: [],
    selectedId: null,
    preferences: { minutes: 25, budget: 800, effort: 'easy', diet: 'any', servings: 2 },
  };
}

function validIds(ids, known) {
  return Array.isArray(ids) ? [...new Set(ids.filter(id => known.includes(id)))] : [];
}

export function restoreKitchen(saved) {
  const initial = initialKitchen();
  if (!saved || typeof saved !== 'object') return initial;

  const preferences = { ...initial.preferences };
  for (const [key, allowed] of Object.entries(preferencesOptions)) {
    if (allowed.includes(saved.preferences?.[key])) preferences[key] = saved.preferences[key];
  }

  const checked = {};
  for (const recipe of recipes) {
    const items = validIds(saved.checked?.[recipe.id], recipe.ingredients.map(item => item.id));
    if (items.length) checked[recipe.id] = items;
  }

  const plan = {};
  for (const day of planDays()) {
    const entry = saved.plan?.[day.key];
    if (recipes.some(recipe => recipe.id === entry?.recipeId) && preferencesOptions.servings.includes(entry?.servings)) {
      plan[day.key] = { recipeId: entry.recipeId, servings: entry.servings };
    }
  }
  const products = new Map();
  if (Array.isArray(saved.products)) {
    for (const entry of saved.products) {
      const product = normalizeProduct(entry);
      if (product) products.set(product.code, product);
    }
  }

  return {
    pantry: Array.isArray(saved.pantry) ? validIds(saved.pantry, Object.keys(ingredients)) : initial.pantry,
    checked,
    plan,
    planChecked: validIds(saved.planChecked, Object.keys(ingredients)),
    products: [...products.values()],
    selectedId: recipes.some(recipe => recipe.id === saved.selectedId) ? saved.selectedId : null,
    preferences,
  };
}

export function toggleItem(items, id) {
  return items.includes(id) ? items.filter(item => item !== id) : [...items, id];
}

export function mealDetails(recipe, pantry, servings) {
  const onHand = new Set(pantry);
  const items = recipe.ingredients.map(item => ({
    ...item,
    amount: item.amount * servings,
    cents: item.cents * servings,
    onHand: onHand.has(item.id),
  }));
  const missing = items.filter(item => !item.onHand);

  return { ...recipe, items, missing, estimate: missing.reduce((total, item) => total + item.cents, 0) };
}

export function planDays(today = new Date()) {
  return Array.from({ length: 3 }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + index);
    const parts = [date.getFullYear(), date.getMonth() + 1, date.getDate()];
    return { key: parts.map(part => String(part).padStart(2, '0')).join('-'), date };
  });
}

export function plannedDinners(days, plan, pantry) {
  return days.map(day => {
    const entry = plan[day.key];
    const recipe = recipes.find(item => item.id === entry?.recipeId);
    return { ...day, servings: entry?.servings, meal: recipe ? mealDetails(recipe, pantry, entry.servings) : null };
  });
}

export function planGroceries(dinners) {
  const list = new Map();
  for (const { meal } of dinners) {
    for (const item of meal?.items ?? []) {
      if (!list.has(item.id)) list.set(item.id, { id: item.id, onHand: item.onHand, cents: 0, quantities: [] });
      const total = list.get(item.id);
      const part = total.quantities.find(entry => entry.unit === item.unit);
      if (part) part.amount += item.amount;
      else total.quantities.push({ amount: item.amount, unit: item.unit });
      total.cents += item.cents;
    }
  }
  const items = [...list.values()];
  return { name: 'Three-night plan', items, missing: items.filter(item => !item.onHand) };
}

export function normalizeProduct(value) {
  if (!validBarcode(value?.code) || typeof value.name !== 'string' || !value.name.trim()) return null;
  const text = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
  const observation = value.observation;
  const hasPrice = Number.isSafeInteger(observation?.cents) && observation.cents >= 0 &&
    /^\d{4}-\d{2}-\d{2}$/.test(observation.date) && Number.isFinite(Date.parse(observation.date));
  return {
    code: value.code,
    name: text(value.name, 120),
    brand: text(value.brand, 120),
    quantity: text(value.quantity, 60),
    image: typeof value.image === 'string' && /^https:\/\/images\.openfoodfacts\.org\//.test(value.image) ? value.image : null,
    observation: hasPrice ? { cents: observation.cents, date: observation.date } : null,
    priceStatus: hasPrice ? 'found' : value.priceStatus === 'unavailable' ? 'unavailable' : 'none',
    ingredientId: Object.hasOwn(ingredients, value.ingredientId) ? value.ingredientId : null,
  };
}

function matchesDiet(recipe, diet) {
  if (diet === 'any') return true;
  if (diet === 'vegetarian') return recipe.diet === 'vegetarian' || recipe.diet === 'vegan';
  return recipe.diet === 'vegan';
}

export function recommendMeals(pantry, preferences) {
  return recipes.filter(recipe => recipe.minutes <= preferences.minutes &&
    (preferences.effort === 'any' || recipe.effort === 'easy') && matchesDiet(recipe, preferences.diet))
    .map(recipe => mealDetails(recipe, pantry, preferences.servings))
    .filter(recipe => recipe.estimate <= preferences.budget)
    .sort((a, b) => a.missing.length - b.missing.length || a.estimate - b.estimate || a.minutes - b.minutes);
}

const fractions = { 0.25: '¼', 0.5: '½', 0.75: '¾' };
const plurals = { pinch: 'pinches', leaf: 'leaves' };

export function quantity(item) {
  if (item.quantities) return item.quantities.map(quantity).join(' + ');
  const whole = Math.floor(item.amount);
  const fraction = fractions[item.amount - whole];
  const amount = fraction ? `${whole || ''}${fraction}` : String(item.amount);
  const unit = item.amount > 1 && ['cup', 'slice', 'clove', 'can', 'pinch', 'leaf'].includes(item.unit)
    ? plurals[item.unit] ?? `${item.unit}s` : item.unit;
  return unit ? `${amount} ${unit}` : amount;
}

export function money(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}
