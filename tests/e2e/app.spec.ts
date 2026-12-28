import { expect, test, type Page } from '@playwright/test';

async function setUp(page: Page, foods = ['spinach', 'eggs', 'chicken thighs']) {
  await page.goto('/app');
  await page.getByRole('button', { name: 'Set up my kitchen' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  for (const food of foods) {
    await page.getByLabel('Food to add').fill(food);
    await page.getByLabel('Food to add').press('Enter');
  }
  await page.getByRole('button', { name: /See tonight|Skip/ }).click();
  await expect(page.locator('.pick')).toBeVisible();
}
const tab = (page: Page, name: string) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click();

test('from an empty fridge to a cooked dinner', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await setUp(page);
  await page.locator('.pick h1 a').click();
  await page.getByRole('link', { name: 'Start cooking' }).click();
  await expect(page.getByText(/^Step 1 of/)).toBeVisible();
  while (!await page.getByRole('button', { name: 'Done cooking' }).isVisible()) await page.getByRole('button', { name: 'Next step' }).click();
  await page.getByRole('button', { name: 'Done cooking' }).click();
  await page.getByRole('group', { name: 'Leftover portions' }).getByRole('button', { name: 'More' }).click();
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(page.getByRole('heading', { name: 'Dinner’s done.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'An idea for tomorrow' })).toBeVisible();
  await tab(page, 'Kitchen');
  await expect(page.getByText('1 portion')).toBeVisible();
  await expect(page.getByText(/In the last 30 days you ate/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('planning fills the list, and shopping fills the kitchen', async ({ page }) => {
  await setUp(page);
  await tab(page, 'Week');
  await page.getByRole('button', { name: 'Plan the week for me' }).click();
  await expect(page.getByText('Pick a dinner')).toHaveCount(0);
  await tab(page, 'Shopping');
  const first = page.getByRole('checkbox').first();
  const name = await first.locator('.name').innerText();
  await first.click();
  await expect(first).toBeChecked();
  await page.getByRole('button', { name: 'Put 1 thing away' }).click();
  await tab(page, 'Kitchen');
  await expect(page.locator('.item .name', { hasText: name }).first()).toBeVisible();
});

test('a scanned product Rusk can’t place gets no use-by claim', async ({ page }) => {
  await setUp(page);
  await tab(page, 'Kitchen');
  await page.route('**/api/v1/products/*', route => route.fulfill({ json: { barcode: '3017620422003', name: 'Orange chicken', brand: null, size: '600 g', image: null, ingredientId: null, place: null, source: '' } }));
  await page.getByLabel('Scan a barcode').click();
  await page.getByLabel('Barcode digits').fill('3017620422003');
  await page.getByRole('button', { name: 'Look up' }).click();
  await expect(page.getByText(/can’t tell which food Orange chicken is/)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'No use-by day' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Keeps for months' })).toHaveCount(0);
});

test('keeps working offline and catches up', async ({ page, context }) => {
  await setUp(page);
  await page.waitForFunction(async () => Boolean(navigator.serviceWorker.controller) &&
    Boolean(await (await caches.open('rusk-shell-v1')).match('/api/v1/recipes?limit=500')));
  await context.setOffline(true);
  await page.goto('/app/shop');
  await page.getByLabel('Add to the list').fill('Olive oil');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByText('1 change is saved here')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('checkbox', { name: 'Olive oil' })).toBeVisible();
  await tab(page, 'Recipes');
  await expect(page.locator('.list .item').first()).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText(/Offline/)).toHaveCount(0, { timeout: 20_000 });
  await expect.poll(async () => (await (await page.request.get('/api/v1/kitchen')).json()).groceries.map((item: { name: string }) => item.name)).toContain('Olive oil');
});

test('a second phone joins once with an invite', async ({ page, browser }) => {
  await setUp(page);
  await page.getByRole('link', { name: 'Settings' }).click();
  await page.getByRole('button', { name: /Invite someone/ }).click();
  const code = await page.locator('.code').innerText();
  for (const works of [true, false]) {
    const phone = await browser.newContext();
    const other = await phone.newPage();
    await other.goto(`/app/join#${code}`);
    await other.getByRole('button', { name: 'Join', exact: true }).click();
    if (works) {
      await tab(other, 'Kitchen');
      await expect(other.getByText('Spinach')).toBeVisible();
    } else await expect(other.getByText(/doesn’t open a kitchen/)).toBeVisible();
    await phone.close();
  }
});

test('keys open one kitchen, and other sites can’t change it', async ({ page, playwright, baseURL }) => {
  await setUp(page);
  const make = async (kind: string) => (await (await page.request.post('/api/v1/kitchen/keys', { data: { kind } })).json()).key as string;
  const [key, feed] = [await make('api'), await make('feed')];
  const outside = await playwright.request.newContext({ baseURL });
  const headers = { Authorization: `Bearer ${key}` };
  expect((await outside.get('/api/v1/kitchen')).status()).toBe(401);
  expect((await outside.get('/api/v1/kitchen', { headers })).status()).toBe(200);
  expect((await outside.post('/api/v1/kitchen/keys', { headers, data: { kind: 'api' } })).status()).toBe(401);
  expect((await outside.get('/api/v1/kitchen', { headers: { Authorization: `Bearer ${feed}` } })).status()).toBe(401);
  expect(await (await outside.get(`/api/v1/calendar/${feed}.ics`)).text()).toContain('Use up: Chicken thighs');
  expect((await page.request.patch('/api/v1/kitchen', { headers: { Origin: 'https://elsewhere.example' }, data: { name: 'Taken' } })).status()).toBe(403);
});

test('your own recipe, added without signal, is planned and shopped for', async ({ page, context }) => {
  await setUp(page);
  await tab(page, 'Recipes');
  await page.getByRole('link', { name: 'Add yours' }).click();
  await page.getByRole('button', { name: 'Save recipe' }).click();
  await expect(page.locator('form').getByRole('alert')).toHaveText('Give it a name.');
  await context.setOffline(true);
  await page.getByLabel('Name').fill('Gran’s leek pasta');
  await page.getByLabel('Ingredients, one on each line').fill('- 400 g pasta\n- 2 leeks\n- 1 sachet of zorblax');
  await expect(page.getByText(/Rusk doesn’t know “1 sachet of zorblax”/)).toBeVisible();
  await page.getByLabel('Steps, one on each line').fill('1. Boil the pasta for 9 minutes.\n2. Stir in the leeks.');
  await page.getByRole('button', { name: 'Save recipe' }).click();
  await expect(page.getByRole('heading', { name: 'Gran’s leek pasta' })).toBeVisible();
  await expect(page.locator('.steps li')).toHaveCount(2);
  await context.setOffline(false);
  await page.getByRole('button', { name: 'Plan it' }).click();
  await page.getByRole('button', { name: 'Tonight' }).click();
  await tab(page, 'Shopping');
  await expect(page.getByRole('checkbox', { name: /Leeks/ })).toBeVisible({ timeout: 25_000 });
  await tab(page, 'Recipes');
  await page.getByRole('button', { name: 'Yours' }).click();
  await page.getByRole('link', { name: /Gran’s leek pasta/ }).click();
  await page.getByRole('link', { name: 'Edit' }).click();
  await page.getByRole('button', { name: 'Delete this recipe' }).click();
  await page.getByRole('button', { name: 'Delete recipe' }).click();
  await expect(page.getByText('Gran’s leek pasta')).toHaveCount(0);
});

test('a recipe the server refuses keeps its text until there is room', async ({ page }) => {
  await setUp(page);
  let full = true;
  await page.route('**/api/v1/kitchen/recipes/*', route => full && route.request().method() === 'PUT'
    ? route.fulfill({ status: 409, json: { error: { code: 'full', message: 'Your kitchen is full.' } } }) : route.fallback());
  await tab(page, 'Recipes');
  await page.getByRole('link', { name: 'Add yours' }).click();
  await page.getByLabel('Name').fill('Leek soup');
  await page.getByLabel('Ingredients, one on each line').fill('2 leeks');
  await page.getByLabel('Steps, one on each line').fill('Boil the leeks.');
  await page.getByRole('button', { name: 'Save recipe' }).click();
  await expect(page.getByText('Your kitchen is full. Your text is kept under Recipes.')).toBeVisible();
  await page.goto('/app/recipes');
  await expect(page.getByText('“Leek soup” wasn’t saved.')).toBeVisible();
  await page.getByRole('link', { name: 'Finish it' }).click();
  await expect(page.getByLabel('Steps, one on each line')).toHaveValue('Boil the leeks.');
  full = false;
  await page.getByRole('button', { name: 'Save recipe' }).click();
  await expect(page.getByRole('heading', { name: 'Leek soup' })).toBeVisible();
  await tab(page, 'Recipes');
  await expect(page.getByText('wasn’t saved')).toHaveCount(0);
});

test('a recipe read from a link fills the form for checking', async ({ page }) => {
  await setUp(page);
  await page.route('**/api/v1/kitchen/recipes/read', route => route.fulfill({ json: { recipe: { title: 'Leek soup', minutes: 40, serves: 4, ingredients: ['2 leeks', '1 potato'], steps: ['Chop.', 'Boil.'], source: 'https://www.example.org/soup' } } }));
  await tab(page, 'Recipes');
  await page.getByRole('link', { name: 'Add yours' }).click();
  await page.getByLabel('Copy it from a link').fill('example.org/soup');
  await page.getByRole('button', { name: 'Read it' }).click();
  await expect(page.getByLabel('Name')).toHaveValue('Leek soup');
  await page.getByRole('button', { name: 'Save recipe' }).click();
  await expect(page.getByRole('link', { name: 'From example.org' })).toHaveAttribute('href', 'https://www.example.org/soup');
});
