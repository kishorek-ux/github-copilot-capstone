import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('axe-core can analyze a minimal static fixture', async ({ page }) => {
  await page.setContent(`<!doctype html>
    <html lang="en">
      <head><title>Accessibility smoke fixture</title></head>
      <body>
        <main>
          <h1>Accessibility smoke fixture</h1>
          <p>Minimal static content used to verify the axe integration.</p>
        </main>
      </body>
    </html>`);

  const results = await new AxeBuilder({ page }).analyze();

  expect(results.violations).toEqual([]);
});
