# Barcodes

Turns a barcode into a food.

**Where:** `src/server/products.ts`. The camera part is in `src/client/add-food.tsx`.

**How it works:** the check digit is tested first, then the copy kept for 30 days, and only then Open Food Facts. The product's name and categories are matched to a food Rusk knows.

**Talks to**
- Open Food Facts, a free public database.
- The [recipes and foods](catalogue.md), to match the product.
- The [limits](limits.md) and the [database](database.md), so the same tin is looked up once and not each time.

**How it fails**
- When the match is in doubt, the food is marked unknown. A wrong match would plan dinner around food nobody has, so orange chicken is not raw chicken.
- When Open Food Facts is down or has never seen the barcode, the cook is asked to type the food in.
