import type { Metadata } from 'next';
import Link from 'next/link';
import measured from '../../../data/measured.json';
import { UseByDot } from '@/client/parts';
import { ingredient, ingredients } from '@/domain/catalogue';
import { formatAmount } from '@/domain/parse';
import { rank } from '@/domain/rank';
import { defaultPreferences } from '@/domain/types';
import { recipes, recipesById } from '@/server/book';
import { exampleWeek } from '@/site/example';
import { Bars, Site } from '@/site/shell';

export const metadata: Metadata = { title: 'How it works', description: 'How Rusk decides what you should cook tonight, and how much food that saves.', alternates: { canonical: '/how' } };

export default function Page() {
  const estimated = ingredients.filter(item => item.source === 'Rusk').length;
  const { fridge, monday } = exampleWeek();
  const lines = recipesById.get('shrimp-creole')!.lines.filter(line => line.item && line.qty).slice(0, 4);
  const top = rank(recipes, { pantry: fridge, today: monday, preferences: defaultPreferences }).slice(0, 4);
  return <Site><div className="page prose explain">
    <h1 className="page-title">How it works</h1>
    <p className="lead">Most recipe apps start with what you feel like eating. Rusk starts with what you’ll otherwise throw away.</p>

    <section><div><h2>It dates your food</h2>
    <p>Rusk knows {ingredients.length} foods. For each one it looks up how long it keeps in the fridge, the freezer or the cupboard, and counts from the day you add it. The times are the USDA’s, and Rusk takes the short end of every range. {estimated} foods aren’t in that data, so those are our own estimate and <Link href="/keeps">marked with a star</Link>.</p></div>
    <ul className="list">{fridge.slice(0, 5).map(food => <li key={food.id} className="item"><UseByDot useBy={food.useBy} today={monday} /><span className="grow name">{food.name}</span></li>)}</ul></section>

    <section><div><h2>It reads the recipes</h2>
    <p>Recipes are written for people: “1 1/2 cups (about 350 ml) of chicken stock, or water”. Rusk reads each line into a food, an amount and a unit, so it can compare them with your kitchen and scale them. It fully understands {recipes.filter(recipe => recipe.known).length} of the {recipes.length} recipes. If even one line is unclear, that recipe is never offered to anyone who has a diet or something to avoid.</p></div>
    <ul className="list">{lines.map(line => <li key={line.raw} className="item"><span className="grow"><span className="soft small">{line.raw}</span><span className="name">{ingredient(line.item)!.name}</span></span><span className="side">{formatAmount(line.qty!, line.unit ?? 'piece')}</span></li>)}</ul></section>

    <section><div><h2>It scores tonight</h2>
    <p>Every dinner gets points for the food it uses, and food on its last day is worth the most. It loses points for each thing you’d have to buy and for a long cooking time. Food past its day doesn’t count as something you have. That decision stays yours.</p></div>
    <ol className="list">{top.map(result => <li key={result.recipe.id} className="item"><span className="grow"><span className="name">{result.recipe.title}</span><span className="soft small">{result.uses.filter(item => item.useBy).map(item => item.name).join(', ')}</span></span><span className="side">{Math.round(result.score)} points</span></li>)}</ol></section>

    <h2>It plans in order</h2>
    <p>For a week, Rusk goes night by night. Food given to Monday’s dinner is gone by Tuesday, and each night only counts what will still be good. It also tries not to repeat a meat or a cuisine two nights running.</p>

    <h2 id="measured">What that saves</h2>
    <p>We generated {measured.kitchens.toLocaleString('en-US')} kitchens with 14 foods each, in proportion to how often the recipes need them, and gave each food a random part of its storage life. Then we planned {measured.nights} dinners three ways and counted how much of the food due that week was cooked by its day.</p>
    <Bars rows={[['Rusk', measured.rusk], ['Whatever uses the most food at home, ignoring dates', measured.most], ['Any dinner that uses something at home', measured.any]]} />
    <p>This is a simulation. It assumes you cook every planned dinner and that a dinner finishes what it uses, so a real home will save less. The code is in the repository, and <code>npm run measure</code> gives the same numbers.</p>

    <h2 id="limits">What Rusk can and can’t do</h2>
    <p>It can:</p><ul>
      <li>Work out a use-by day for {ingredients.filter(item => item.source).length} foods, mostly from USDA storage data</li>
      <li>Suggest dinners from {recipes.length} real recipes, and plan the week</li>
      <li>Take recipes of your own, typed in or read from a link</li>
      <li>Keep one kitchen, plan and shopping list for everyone at home</li>
      <li>Respect vegetarian, vegan and pescatarian diets, and ten things to avoid</li>
      <li>Read barcodes, run cooking timers and put dinners in your calendar</li>
    </ul>
    <p>It can’t:</p><ul>
      <li>Know if food is safe. A date is an estimate, so look and smell</li>
      <li>Promise to catch every allergen. Check the label if it matters</li>
      <li>Track amounts. Half an onion counts as onions</li>
      <li>Send notifications</li>
    </ul>

    <h2>What it’s made of</h2>
    <p>The rules are plain functions that run in two places: on the server, and on your phone so it can keep working without signal. Changes you make offline wait in a queue, and each one is safe to send twice. Kitchens live in Postgres. The app, the website and the <Link href="/developers">public API</Link> are one Next.js project.</p>
  </div></Site>;
}
