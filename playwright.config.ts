import { defineConfig } from '@playwright/test';

const port = Number(process.env.PORT ?? 3210);

// Needs a build first: npm run build && npm run test:e2e
export default defineConfig({
  testDir: 'tests/e2e', fullyParallel: true, reporter: 'list',
  use: {
    baseURL: `http://localhost:${port}`, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    launchOptions: { executablePath: process.env.CHROME_PATH },
  },
  webServer: { command: `npx next start -p ${port}`, url: `http://localhost:${port}/api/v1/health`, reuseExistingServer: true, env: { VISITS_PER_MINUTE: '100000', KITCHENS_PER_VISITOR: '250' } },
});
