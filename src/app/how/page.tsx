import type { Metadata } from 'next';
import Link from 'next/link';
import measured from '../../../data/measured.json';
import { ingredients } from '@/domain/catalogue';
import { recipes } from '@/server/book';
import { Bars, Site } from '@/site/shell';

export const metadata: Metadata = { title: 'How it works', description: 'How Rusk decides what you should cook tonight, and how much food that saves.', alternates: { canonical: '/how' } };

export default function Page() {
  const estimated = ingredients.filter(item => item.source === 'Rusk').length;
  return <Site><div className="page prose">
    <h1 className="page-title">How it works</h1>
    <p className="lead">Most recipe apps start with what you feel like eating. Rusk starts with what you’ll otherwise throw away.</p>

    <h2>It dates your food</h2>
    <p>Rusk knows {ingredients.length} foods. For each one it looks up how long it keeps in the fridge, the freezer or the cupboard, and counts from the day you add it. The times are the USDA’s, and Rusk takes the short end of every range. {estimated} foods aren’t in that data, so those are our own estimate and <Link href="/keeps">marked with a star</Link>.</p>

    <h2>It reads the recipes</h2>
    <p>Recipes are written for people: “1 1/2 cups (about 350 ml) of chicken stock, or water”. Rusk reads each line into a food, an amount and a unit, so it can compare them with your kitchen and scale them. It fully understands {recipes.filter(recipe => recipe.known).length} of the {recipes.length} recipes. If even one line is unclear, that recipe is never offered to anyone who has a diet or something to avoid.</p>

    <h2>It scores tonight</h2>
    <p>Every dinner gets points for the food it uses, and food on its last day is worth the most. It loses points for each thing you’d have to buy and for a long cooking time. Food past its day doesn’t count as something you have. That decision stays yours.</p>

    <h2>It plans in order</h2>
    <p>For a week, Rusk goes night by night. Food given to Monday’s dinner is gone by Tuesday, and each night only counts what will still be good. It also tries not to repeat a meat or a cuisine two nights running.</p>

    <h2 id="measured">What that saves</h2>
    <p>We generated {measured.kitchens.toLocaleString('en-US')} kitchens with 14 foods each, in proportion to how often the recipes need them, and gave each food a random part of its storage life. Then we planned {measured.nights} dinners three ways and counted how much of the food due that week was cooked by its day.</p>
    <Bars rows={[['Rusk', measured.rusk], ['Whatever uses the most food at home, ignoring dates', measured.most], ['Any dinner that uses something at home', measured.any]]} />
    <p>This is a simulation. It assumes you cook every planned dinner and that a dinner finishes what it uses, so a real home will save less. The code is in the repository, and <code>npm run measure</code> gives the same numbers.</p>

    <h2>What it’s made of</h2>
    <p>The rules are plain functions that run in two places: on the server, and on your phone so it can keep working without signal. Changes you make offline wait in a queue, and each one is safe to send twice. Kitchens live in Postgres. The app, the website and the <Link href="/developers">public API</Link> are one Next.js project.</p>
  </div></Site>;
}
