import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function enterDiscovery(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continue as demo' }).click();
  await page.getByRole('textbox', { name: 'Fictional demo name' }).fill('Cart Demo');
  await page.getByRole('button', { name: 'Continue to location selection' }).click();
  await page.getByRole('radio', { name: 'Chennai (TN)' }).check();
  await page.getByRole('button', { name: 'Continue with this location' }).click();
  await expect(page.getByRole('heading', { name: 'Restaurants and menus' })).toBeVisible();
}

test('adds menu items and enforces the six-item limit with keyboard-operable controls', async ({
  page,
}) => {
  await enterDiscovery(page);
  await page.getByRole('button', { name: 'View menu for Amma Kitchen' }).click();

  const menu = page.getByRole('region', { name: 'Menu for Amma Kitchen' });
  const dosaCard = menu.getByRole('article', { name: 'Menu item: Masala Dosa' });
  await dosaCard
    .getByRole('button', { name: 'Add to cart: Masala Dosa from Amma Kitchen' })
    .click();

  const cart = page.getByRole('region', { name: 'Your cart' });
  const cartLine = cart.getByRole('article', { name: 'Masala Dosa from Amma Kitchen' });
  const increase = cartLine.getByRole('button', {
    name: 'Increase Masala Dosa from Amma Kitchen',
  });
  await increase.focus();
  await page.keyboard.press('Enter');
  await expect(cartLine.getByText('Quantity: 2')).toBeVisible();

  for (let quantity = 2; quantity < 6; quantity += 1) {
    await increase.click();
  }
  await expect(cartLine.getByText('Quantity: 6')).toBeVisible();
  await expect(cartLine.getByText('Line total: ₹720')).toBeVisible();
  await expect(increase).toBeDisabled();
  await cartLine
    .getByRole('button', { name: 'Decrease Masala Dosa from Amma Kitchen' })
    .click();
  await expect(cartLine.getByText('Quantity: 5')).toBeVisible();
  await expect(increase).toBeEnabled();
  await increase.click();
  await expect(cartLine.getByText('Quantity: 6')).toBeVisible();

  await expect(
    cartLine.getByRole('button', { name: 'Decrease Masala Dosa from Amma Kitchen' }),
  ).toBeVisible();
  await expect(
    cartLine.getByRole('button', { name: 'Remove Masala Dosa from Amma Kitchen' }),
  ).toBeVisible();

  await page.reload();
  await expect(page.getByRole('link', { name: 'View cart (6 items)' })).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Your cart' }).getByText('Line total: ₹720'),
  ).toBeVisible();
});

test('supports multiple restaurant groups and excludes blocked amounts from the eligible subtotal', async ({
  page,
}) => {
  await enterDiscovery(page);

  for (const restaurant of ['Amma Kitchen', 'Dosa Corner', 'Idli House']) {
    await page.getByRole('button', { name: `View menu for ${restaurant}` }).click();
    const menu = page.getByRole('region', { name: `Menu for ${restaurant}` });
    if (restaurant === 'Idli House') {
      await expect(menu.getByText('Not delivering right now')).toBeVisible();
    }
    await menu
      .getByRole('article', { name: 'Menu item: Masala Dosa' })
      .getByRole('button', {
        name: `Add to cart: Masala Dosa from ${restaurant}`,
      })
      .click();
    await page.getByRole('button', { name: 'Back to restaurants' }).click();
  }

  const cart = page.getByRole('region', { name: 'Your cart' });
  await expect(cart.getByRole('region')).toHaveCount(3);
  await expect(cart.getByText('Eligible subtotal: ₹240')).toBeVisible();
  await expect(
    cart.getByText('Blocked items (not included in eligible subtotal): ₹120'),
  ).toBeVisible();
  await expect(
    cart.getByText('Not delivering right now. These items cannot be checked out.'),
  ).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('schedules an unavailable item with the chosen non-calendar display label', async ({
  page,
}) => {
  await enterDiscovery(page);
  await page.getByRole('button', { name: 'View menu for Amma Kitchen' }).click();

  const menu = page.getByRole('region', { name: 'Menu for Amma Kitchen' });
  await menu
    .getByRole('article', { name: 'Menu item: Chicken Curry' })
    .getByRole('button', {
      name: 'Schedule for tomorrow: Chicken Curry from Amma Kitchen',
    })
    .click();

  const cart = page.getByRole('region', { name: 'Your cart' });
  const scheduledLine = cart.getByRole('article', {
    name: 'Chicken Curry from Amma Kitchen',
  });
  await expect(scheduledLine.getByText(/Scheduled for Available tomorrow/)).toContainText(
    'display only; no fulfillment is arranged',
  );
});

test('guards a blocked-only cart and returns from empty cart to browsing without overflow', async ({
  page,
}) => {
  await enterDiscovery(page);
  await page.setViewportSize({ width: 375, height: 900 });
  await page.getByRole('link', { name: 'View cart (0 items)' }).click();

  const cart = page.getByRole('region', { name: 'Your cart' });
  await expect(cart.getByText('Your cart is empty')).toBeVisible();
  await cart.getByRole('link', { name: 'Browse restaurants and menus' }).click();
  await expect(page).toHaveURL(/#overview$/);

  await page.getByRole('button', { name: 'View menu for Idli House' }).click();
  const menu = page.getByRole('region', { name: 'Menu for Idli House' });
  await menu
    .getByRole('article', { name: 'Menu item: Masala Dosa' })
    .getByRole('button', {
      name: 'Add to cart: Masala Dosa from Idli House',
    })
    .click();

  await page.getByRole('link', { name: 'View cart (1 item)' }).click();
  await expect(
    page.getByRole('region', { name: 'Your cart' }).getByText('No eligible items to check out'),
  ).toBeVisible();

  await page.setViewportSize({ width: 1280, height: 900 });
  const dimensions = await page.evaluate(() => ({
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: document.documentElement.clientWidth,
    bodyWidth: document.body.scrollWidth,
  }));
  expect(dimensions.documentWidth).toBeLessThanOrEqual(dimensions.viewportWidth);
  expect(dimensions.bodyWidth).toBeLessThanOrEqual(dimensions.viewportWidth);
});
