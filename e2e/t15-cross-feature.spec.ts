import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

async function tabTo(page: Page, target: Locator, maximumTabs = 500) {
  for (let index = 0; index < maximumTabs; index += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) {
      return;
    }
    await page.keyboard.press('Tab');
  }

  const activeElement = await page.evaluate(() => ({
    tagName: document.activeElement?.tagName,
    text: document.activeElement?.textContent?.trim().slice(0, 80),
    ariaLabel: document.activeElement?.getAttribute('aria-label'),
    outerHTML: document.activeElement?.outerHTML.slice(0, 180),
  }));
  throw new Error(
    `Keyboard focus did not reach ${await target.getAttribute('aria-label')}; active=${JSON.stringify(activeElement)}`,
  );
}

async function expectNoHorizontalOverflow(page: Page, width: number) {
  const dimensions = await page.evaluate(() => ({
    documentWidth: document.documentElement.scrollWidth,
    bodyWidth: document.body.scrollWidth,
    viewportWidth: document.documentElement.clientWidth,
  }));
  expect(dimensions.documentWidth, `document overflow at ${width}px`).toBeLessThanOrEqual(
    dimensions.viewportWidth,
  );
  expect(dimensions.bodyWidth, `body overflow at ${width}px`).toBeLessThanOrEqual(
    dimensions.viewportWidth,
  );
}

test('keyboard-only order journey works at 375px and 1280px without non-app requests', async ({
  browser,
}) => {
  const nonAppRequests: string[] = [];
  const appOrigin = 'http://localhost:4173';

  for (const width of [375, 1280]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    try {
      const page = await context.newPage();
      page.on('request', (request) => {
        if (new URL(request.url()).origin !== appOrigin) {
          nonAppRequests.push(request.url());
        }
      });

      await page.goto('/');
      await expectNoHorizontalOverflow(page, width);
      const continueAsDemo = page.getByRole('button', { name: 'Continue as demo' });
      await tabTo(page, continueAsDemo);
      await page.keyboard.press('Enter');

      const nameInput = page.getByRole('textbox', { name: 'Fictional demo name' });
      await tabTo(page, nameInput);
      await page.keyboard.type('Keyboard Order Demo');
      const continueToLocation = page.getByRole('button', {
        name: 'Continue to location selection',
      });
      await tabTo(page, continueToLocation);
      await page.keyboard.press('Enter');

      const chennai = page.getByRole('radio', { name: 'Chennai (TN)' });
      await tabTo(page, page.getByRole('radio').first());
      await page.keyboard.press('Space');
      await expect(chennai).toBeChecked();
      const continueWithLocation = page.getByRole('button', {
        name: 'Continue with this location',
      });
      await tabTo(page, continueWithLocation);
      await page.keyboard.press('Enter');
      await expect(page.getByRole('heading', { name: 'Restaurants and menus' })).toBeVisible();
      await expectNoHorizontalOverflow(page, width);

      const openMenu = page.getByRole('button', { name: 'View menu for Amma Kitchen' });
      await tabTo(page, openMenu);
      await page.keyboard.press('Enter');
      const addDosa = page.getByRole('button', {
        name: 'Add to cart: Masala Dosa from Amma Kitchen',
      });
      await tabTo(page, addDosa);
      await page.keyboard.press('Enter');

      const cartLink = page.getByRole('link', { name: 'View cart (1 item)' });
      await tabTo(page, cartLink);
      await page.keyboard.press('Enter');
      await expect(page.getByRole('region', { name: 'Your cart' })).toBeVisible();
      await expectNoHorizontalOverflow(page, width);

      const continueToCheckout = page.getByRole('button', { name: 'Continue to checkout' });
      await tabTo(page, continueToCheckout);
      await page.keyboard.press('Enter');

      const houseInput = page.getByRole('textbox', { name: 'Fictional house/building' });
      await tabTo(page, houseInput);
      await page.keyboard.type('Demo Building');
      const streetInput = page.getByRole('textbox', { name: 'Fictional street/locality' });
      await tabTo(page, streetInput);
      await page.keyboard.type('Sample Locality');
      const successChoice = page.getByRole('radio', { name: 'Success' });
      await tabTo(page, successChoice);
      await page.keyboard.press('Space');
      await expect(page.getByRole('radio', { name: 'Success' })).toBeChecked();
      const submit = page.getByRole('button', { name: 'Submit simulated outcome' });
      await tabTo(page, submit);
      await page.keyboard.press('Enter');
      await expect(
        page.getByRole('heading', { name: 'Simulated order confirmed' }),
      ).toBeVisible();
      await expectNoHorizontalOverflow(page, width);

      const backToCart = page.getByRole('button', { name: 'Back to cart' });
      await tabTo(page, backToCart);
      await page.keyboard.press('Enter');
      const browse = page.getByRole('link', { name: 'Browse restaurants and menus' });
      await tabTo(page, browse);
      await page.keyboard.press('Enter');
      const orderHistory = page.getByRole('button', { name: 'Order history' });
      await tabTo(page, orderHistory);
      await page.keyboard.press('Enter');
      await expect(page.getByRole('region', { name: 'Your demo orders' })).toBeVisible();
      await expect(page.getByText('Masala Dosa from Amma Kitchen')).toBeVisible();
      await expectNoHorizontalOverflow(page, width);
    } finally {
      await context.close();
    }
  }

  expect(nonAppRequests).toEqual([]);
});

test('malformed session storage recovers to a usable fresh demo state', async ({ page }) => {
  await page.addInitScript(() => {
    for (const domain of ['profile', 'cart', 'orders', 'likes', 'feedback']) {
      sessionStorage.setItem(`mealmap:session:${domain}`, '{not valid json');
    }
  });
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Welcome to MealMap' })).toBeVisible();
  await expect(page.getByRole('status')).toContainText(
    'A saved demo profile could not be read, so this demo starts fresh.',
  );
  await page.getByRole('button', { name: 'Continue as demo' }).click();
  await page.getByRole('textbox', { name: 'Fictional demo name' }).fill('Recovered Demo');
  await page.getByRole('button', { name: 'Continue to location selection' }).click();
  await page.getByRole('radio', { name: 'Chennai (TN)' }).check();
  await page.getByRole('button', { name: 'Continue with this location' }).click();

  await expect(page.getByRole('heading', { name: 'Restaurants and menus' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'View cart (0 items)' })).toBeVisible();
  await page.getByRole('button', { name: 'Order history' }).click();
  await expect(page.getByText('No demo orders yet')).toBeVisible();
});

test('axe reports accessibility findings for key MealMap screens', async ({ page }) => {
  test.setTimeout(120_000);
  const findings: Array<{
    screen: string;
    id: string;
    impact: string | null;
    help: string;
    targets: string;
  }> = [];
  const audit = async (screen: string) => {
    const result = await new AxeBuilder({ page }).analyze();
    findings.push(
      ...result.violations.map((violation) => ({
        screen,
        id: violation.id,
        impact: violation.impact ?? null,
        help: violation.help,
        targets: JSON.stringify(violation.nodes.map((node) => node.target)),
      })),
    );
  };

  await page.goto('/');
  await audit('welcome');
  await page.getByRole('button', { name: 'Continue as demo' }).click();
  await audit('name entry');
  await page.getByRole('textbox', { name: 'Fictional demo name' }).fill('Axe Audit Demo');
  await page.getByRole('button', { name: 'Continue to location selection' }).click();
  await audit('location selection');
  await page.getByRole('radio', { name: 'Chennai (TN)' }).check();
  await page.getByRole('button', { name: 'Continue with this location' }).click();
  await audit('discovery');

  await page.getByRole('button', { name: 'View menu for Amma Kitchen' }).click();
  await audit('menu');
  await page.getByRole('button', { name: 'Edit profile' }).click();
  await audit('profile editor');
  await page.getByRole('button', { name: 'Close profile editor' }).click();
  await page
    .getByRole('article', { name: 'Menu item: Masala Dosa' })
    .getByRole('button', { name: 'Add to cart: Masala Dosa from Amma Kitchen' })
    .click();
  await page.getByRole('link', { name: 'View cart (1 item)' }).click();
  await audit('cart');
  await page.getByRole('button', { name: 'Continue to checkout' }).click();
  await audit('checkout');
  await page.getByRole('button', { name: 'Back to cart' }).click();
  await page.getByRole('link', { name: 'Back to browsing' }).click();
  await page.getByRole('button', { name: 'Order history' }).click();
  await audit('order history');

  expect(findings, `Axe findings by screen: ${JSON.stringify(findings)}`).toEqual([]);
});
