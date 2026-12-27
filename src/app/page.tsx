import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import measured from '../../data/measured.json';
import { ingredients } from '@/domain/catalogue';
import { addDays, toDay, weekday, weekdayNames } from '@/domain/dates';
import { fillPlan } from '@/domain/plan';
import { match } from '@/domain/rank';
import { defaultPreferences } from '@/domain/types';
import { recipes, recipesById } from '@/server/book';
import { suggest } from '@/server/schemas';
import { readFoods, suggestDinners } from '@/server/suggest';
import { Bars, Site } from '@/site/shell';
import { TryIt } from '@/site/try';

export const metadata: Metadata = { title: { absolute: 'Rusk: cook what’s about to go' }, alternates: { canonical: '/' } };

const start = 'chicken thighs, mushrooms, cream, spinach';

/** A real plan, made by the planner when the site is built. It picks from the recipes that have a photo. */
function exampleWeek() {
  const monday = '2026-01-05';
  const shelf: [string, number | null][] = [['Tomatoes', 1], ['Eggs', 2], ['Tofu', 3], ['Potatoes', 4], ['Chicken thighs', 0], ['Shrimp', 1], ['Leeks', 5], ['Cream', 5], ['Broccoli', 6], ['Bell peppers', 4], ['Onions', null], ['Garlic', null], ['Rice', null], ['Pasta', null]];
  const pantry = readFoods(shelf.map(([name, days]) => ({ name, useBy: days === null ? null : addDays(monday, days) })), monday);
  let stock = pantry;
  return fillPlan({ recipes: recipes.filter(recipe => recipe.photo), pantry, plan: [], today: monday, days: 7, preferences: defaultPreferences }).map(meal => {
    const recipe = recipesById.get(meal.recipeId)!;
    const uses = match(recipe, stock, meal.day).uses.filter(item => item.useBy);
    stock = stock.filter(item => !uses.includes(item));
    return { day: weekday(meal.day), recipe, uses: uses.map(item => item.name.toLowerCase()) };
  });
}

const list = new Intl.ListFormat('en-US');

const phones = [
  ['tonight', 'Tonight', 'One dinner, picked for the food with the least time left. Skip it and you get the next best.'],
  ['week', 'The week', 'Seven nights in the order your food goes off. What’s missing lands on a list, sorted by aisle.'],
  ['cook', 'At the stove', 'One step at a time, large enough to read from across the counter. Every cooking time is a timer.'],
] as const;

export default function Home() {
  const week = exampleWeek();
  return <Site>
    <section className="hero">
      <div>
        <h1>Cook what’s about to go.</h1>
        <p className="lead">Rusk keeps track of how long your food has left and picks a dinner that uses it in time.</p>
        <div className="row" style={{ marginTop: 26, flexWrap: 'wrap' }}><a className="button" href="/app">Set up your kitchen</a><Link className="button plain" href="/install">Put it on your phone</Link></div>
        <p className="soft small" style={{ marginTop: 14 }}>Free. No account, no email, no app store.</p>
      </div>
      <TryIt start={start} first={suggestDinners(suggest.parse({ foods: start.split(',').map(name => ({ name })), limit: 3 }), toDay(new Date()))} />
    </section>

    <section aria-labelledby="week-title">
      <h2 id="week-title" className="unseen">A week planned by Rusk</h2>
      <ol className="shelf">{week.map(({ day, recipe, uses }) => <li key={day}><Link href={`/recipes/${recipe.id}`} prefetch={false}>
        <img src={`/photos/${recipe.id}.webp`} alt="" width="320" height="400" />
        <span className={`dot day-${day}`} aria-hidden="true">{weekdayNames[day]!.slice(0, 2)}</span>
        <span className="unseen">{weekdayNames[day]}: </span><strong>{recipe.title}</strong>
        <span className="soft small">{uses.length ? `Uses the ${list.format(uses)}` : 'Nothing left to rescue'}</span>
      </Link></li>)}</ol>
      <p className="soft small shelf-note">A real plan from Rusk for one example fridge. The dots are the ones restaurant kitchens stick on stored food, one color for each day.</p>
    </section>

    <section className="band">
      <h2>It’s an app, without the app store.</h2>
      <p className="lead">Add it to your home screen from the browser. It opens full screen and works in the store with no signal.</p>
      <ul className="phones">{phones.map(([file, title, text]) => <li key={file}>
        <div className="shot"><Image src={`/screens/${file}.webp`} width={780} height={1688} alt={`Rusk’s ${title.toLowerCase()} screen`} sizes="300px" /></div>
        <h3>{title}</h3><p className="soft">{text}</p>
      </li>)}</ul>
    </section>

    <section className="band split">
      <div><h2>Dates are what make the difference.</h2>
        <p className="lead">We planned a week for {measured.kitchens.toLocaleString('en-US')} simulated kitchens, and counted the food due that week that got cooked before its day.</p>
        <p style={{ marginTop: 14 }}><Link href="/how#measured">How we measured it</Link></p></div>
      <Bars rows={[['Rusk', measured.rusk], ['Cooking whatever uses the most food, ignoring dates', measured.most], ['Any dinner that uses something at home', measured.any]]} />
    </section>

    <section className="band">
      <h2>What it does, and what it doesn’t.</h2>
      <div className="does">
        <div><h3>Rusk does</h3><ul>
          <li>Work out a use-by day for {ingredients.filter(item => item.source).length} foods, mostly from USDA storage data</li>
          <li>Suggest dinners from {recipes.length} real recipes, and plan the week</li>
          <li>Take recipes of your own, typed in or read from a link</li>
          <li>Keep one kitchen, plan and shopping list for everyone at home</li>
          <li>Respect vegetarian, vegan and pescatarian diets, and ten things to avoid</li>
          <li>Read barcodes, run cooking timers and put dinners in your calendar</li>
        </ul></div>
        <div><h3>Rusk doesn’t</h3><ul>
          <li>Know if food is safe. A date is an estimate, so look and smell</li>
          <li>Promise to catch every allergen. Check the label if it matters</li>
          <li>Track amounts. Half an onion counts as onions</li>
          <li>Send notifications, show ads or ask who you are</li>
        </ul></div>
      </div>
      <a className="button" style={{ marginTop: 30 }} href="/app">Set up your kitchen</a>
    </section>
  </Site>;
}
