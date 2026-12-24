# Rusk

Rusk turns pantry staples and packaged groceries into a three-night dinner plan. Scan a barcode from a photo or enter it, connect a product to a recipe ingredient, then choose what to cook. The plan combines ingredient amounts across dinners into one shareable grocery list.

On iPhone, open Rusk in Safari and choose **Share → Add to Home Screen**. Turn on **Open as Web App**, then tap **Add**. [Try Rusk](https://rusk-kitchen.vercel.app/)

## Try the full flow

1. In **Pantry**, open **Look up a barcode** and choose **Try Barilla spaghetti**. The result shows the package photo, size, and latest U.S. package-price observation if the catalog has one.
2. Save it to the pantry as pasta. In **Plan**, fill the next three nights or choose and swap individual dinners.
3. Open **Plan groceries** to check off the combined quantities. Move checked groceries into your pantry or share the remaining list.
4. Open a recipe to see ingredients at the planned serving size. Start **Cook mode** to use the timer and advance one step at a time.

## Product data and availability

- ZXing reads barcode photos on the device. The lookup request contains the barcode digits.
- The product endpoint validates the check digit, then fetches package metadata and photos from Open Food Facts. It uses the catalog’s normalized barcode to query Open Prices for a dated U.S. observation. The function caches successful lookups and handles missing or unavailable data. [Live API example](https://rusk-kitchen.vercel.app/api/product?code=0076808280081)
- Shopping estimates use sample costs per recipe quantity. The lookup labels the collection date of each reported package price. [Open Food Facts API](https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/) · [Open Prices data](https://openfoodfacts.github.io/open-prices/guides/data/)
- Plans, pantry, products, and checklists save on the current device. The Home Screen web app caches its recipe and cooking screens during the first online visit. A barcode lookup needs an internet connection.

## Development and deployment

```sh
npm ci
npm run web
```

The web development server runs the meal planner. The Vercel deployment serves the static app and the product lookup function from one origin.

```sh
npm run build:vercel
vercel deploy --prebuilt --prod
```

The build writes the static app and function to `.vercel/output`. Use `npx expo export --platform ios --platform android` to verify the native bundles.

## Artwork and references

The seven catalog photos were created with built-in ImageGen as natural editorial photographs of the recipe ingredients. The prompts cover lemony chickpea toast, tomato and egg skillet, caprese with torn mozzarella and sourdough, sesame miso rice noodles with cabbage and scallions, white bean and tomato soup, mushroom risotto, and lemon tuna pasta. The new `assets/rusk-icon.png` is a cream folded recipe card with checklist strokes and a paprika check on deep evergreen. The icon prompt asked for a centered, flat square mark with generous Home Screen margins.

Product photos and details come from Open Food Facts and retain source attribution in the app. [Product data and photo licensing](https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/tutorials/license-be-on-the-legal-side/)

Mealie informed the recipe-to-shopping-list flow and Tandoor informed portion scaling. [Mealie](https://github.com/mealie-recipes/mealie) · [Tandoor Recipes](https://github.com/TandoorRecipes/recipes)
