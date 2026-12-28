import type { Metadata } from 'next';
import { recipes } from '@/server/book';
import { Site } from '@/site/shell';

export const metadata: Metadata = { title: 'Sources and privacy', alternates: { canonical: '/about' } };

export default function Page() {
  return <Site><div className="page prose">
    <h1 className="page-title">Sources and privacy</h1>
    <h2>Where the data comes from</h2><ul>
      <li>The {recipes.length} recipes and their photos come from <a href="https://github.com/ronaldl29/public-domain-recipes">Public Domain Recipes</a>, where home cooks give up their copyright. Some titles and notes are ours.</li>
      <li>Storage times come from <a href="https://www.foodsafety.gov/keep-food-safe/foodkeeper-app">FoodKeeper</a>, by the USDA, Cornell University and the Food Marketing Institute. We use the short end of each range. <a href="/keeps">See them all</a>.</li>
      <li>Barcodes are looked up in <a href="https://world.openfoodfacts.org">Open Food Facts</a>, under the Open Database License.</li>
    </ul>
    <h2>What Rusk can get wrong</h2><p>A use-by day is an estimate. It can’t know how warm your fridge is or how long the food sat in the store. Allergens are read from ingredient lists, which can be incomplete. If a mistake could make you ill, check the label yourself.</p>
    <h2>What Rusk stores</h2><p>Your kitchen’s name, food, plans, list, preferences and any recipes you add. Only your kitchen can see those. It has no email, no name and no ads or tracking. One cookie keeps your phone signed in to your kitchen. To stop abuse, Rusk counts recent requests from each network address and each kitchen.</p>
    <p>When you look up a barcode, Open Food Facts receives the number from our server, not from your phone. Deleting your kitchen in Settings deletes all of it for everyone who shares it.</p>
  </div></Site>;
}
