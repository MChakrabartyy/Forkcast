import { expect, test } from '@playwright/test';

for (const path of ['/', '/how', '/recipes', '/recipes/carbonara', '/keeps', '/developers', '/install', '/about', '/app']) {
  for (const width of [360, 1280]) {
    test(`${path} fits at ${width}px without errors`, async ({ page }) => {
      const errors: string[] = [];
      // A first visit to the app asks for a kitchen and gets a 401. That's how it knows to show the welcome screen.
      page.on('console', message => { if (message.type() === 'error' && !/401/.test(message.text())) errors.push(message.text()); });
      page.on('pageerror', error => errors.push(error.message));
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path, { waitUntil: 'networkidle' });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    });
  }
}

test('the home page finds a dinner', async ({ page }) => {
  await page.goto('/');
  const found = page.locator('.found a');
  await expect(found).toHaveCount(3);
  await page.getByLabel('What needs eating?').fill('eggs, spinach, dragon scales');
  await page.getByRole('button', { name: 'Find a dinner' }).click();
  await expect(page.getByText('Rusk doesn’t know dragon scales yet.')).toBeVisible();
  await expect(found.first()).toContainText('spinach');
  await expect(found.first()).toContainText('eggs');
  await page.getByRole('button', { name: 'tofu, broccoli' }).click();
  await expect(found.first()).toContainText('tofu');
  await page.getByLabel('What needs eating?').fill('dragon scales');
  await page.getByRole('button', { name: 'Find a dinner' }).click();
  await expect(page.getByText('None of our dinners use that.')).toBeVisible();
});
