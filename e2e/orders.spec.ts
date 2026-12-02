import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function enterDiscovery(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continue as demo' }).click();
  await page.getByRole('textbox', { name: 'Fictional demo name' }).fill('Order History Demo');
  await page.getByRole('button', { name: 'Continue to location selection' }).click();
  await page.getByRole('radio', { name: 'Chennai (TN)' }).check();
  await page.getByRole('button', { name: 'Continue with this location' }).click();
  await expect(page.getByRole('heading', { name: 'Restaurants and menus' })).toBeVisible();
}

async function createOrderWithAvailableAndUnavailableItems(page: Page) {
  await page.getByRole('button', { name: 'View menu for Amma Kitchen' }).click();
  const menu = page.getByRole('region', { name: 'Menu for Amma Kitchen' });
  await menu
    .getByRole('article', { name: 'Menu item: Masala Dosa' })
    .getByRole('button', {
      name: 'Add to cart: Masala Dosa from Amma Kitchen',
    })
    .click();

  const unavailableCard = menu.locator('.menu-item-card').filter({
    hasText: 'Available to order tomorrow',
  }).first();
  const unavailableName = (await unavailableCard.locator('h3').innerText()).trim();
  await unavailableCard
    .getByRole('button', {
      name: `Schedule for tomorrow: ${unavailableName} from Amma Kitchen`,
    })
    .click();

  const cart = page.getByRole('region', { name: 'Your cart' });
  await cart.getByRole('button', { name: 'Continue to checkout' }).click();
  const checkout = page.getByRole('region', { name: 'Review your order' });
  await checkout.getByRole('textbox', { name: 'Fictional house/building' }).fill('Demo Building');
  await checkout.getByRole('textbox', { name: 'Fictional street/locality' }).fill('Sample Locality');
  await checkout.getByRole('radio', { name: 'Success' }).check();
  await checkout.getByRole('button', { name: 'Submit simulated outcome' }).click();
  await expect(
    checkout.getByRole('heading', { name: 'Simulated order confirmed' }),
  ).toBeVisible();
  await checkout.getByRole('button', { name: 'Back to cart' }).click();
}

test('session history reorders only current eligible items and leaves normal cart scheduling available', async ({
  browser,
  page,
}) => {
  await enterDiscovery(page);
  await createOrderWithAvailableAndUnavailableItems(page);

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Restaurants and menus' })).toBeVisible();
  await page.getByRole('button', { name: 'Order history' }).click();
  const history = page.getByRole('region', { name: 'Your demo orders' });
  await expect(history.getByText(/stored only for this browser session/i)).toBeVisible();
  await expect(history.getByRole('article', { name: /Order demo-order-/ })).toBeVisible();

  const orderData = await page.evaluate(() =>
    JSON.parse(window.sessionStorage.getItem('mealmap:session:orders') ?? 'null'),
  );
  expect(orderData.data).toHaveLength(1);
  const unavailableLine = orderData.data[0].lines.find(
    (line: { scheduledFor?: string }) => line.scheduledFor === 'Available tomorrow',
  );
  expect(unavailableLine).toBeDefined();
  const unavailableName = await history.locator('.order-lines li').nth(1).innerText();
  const itemName = unavailableName.match(/× (.+) from /)?.[1];
  expect(itemName).toBeTruthy();

  await history.getByRole('button', { name: /Reorder items from demo-order-/ }).click();
  await expect(
    history.getByText(/rechecked against your latest city, cart, and catalog/i),
  ).toBeVisible();
  await expect(
    history.getByText(/This item is currently unavailable\. Reorder does not schedule unavailable items\./),
  ).toBeVisible();
  const cartAfterAvailableReorder = await page.evaluate(() =>
    JSON.parse(window.sessionStorage.getItem('mealmap:session:cart') ?? 'null'),
  );
  expect(cartAfterAvailableReorder.data).toHaveLength(1);
  expect(cartAfterAvailableReorder.data[0].offeringId).toBe(
    orderData.data[0].lines[0].offeringId,
  );
  await expect(
    history.getByRole('button', { name: `Add ${itemName} as “Available tomorrow”` }),
  ).toHaveCount(0);
  await expect(
    history
      .getByRole('region', { name: /Reorder results for demo-order-/ })
      .getByText(/No order was placed/),
  ).toBeVisible();
  const ordersAfterReorder = await page.evaluate(() =>
    JSON.parse(window.sessionStorage.getItem('mealmap:session:orders') ?? 'null'),
  );
  expect(ordersAfterReorder.data).toHaveLength(1);

  await history.getByRole('link', { name: 'Back to browsing' }).click();
  await page.getByRole('button', { name: 'View menu for Amma Kitchen' }).click();
  const ammaMenu = page.getByRole('region', { name: 'Menu for Amma Kitchen' });
  await ammaMenu
    .getByRole('button', {
      name: `Schedule for tomorrow: ${itemName} from Amma Kitchen`,
    })
    .click();
  const cartAfterScheduleChoice = await page.evaluate(() =>
    JSON.parse(window.sessionStorage.getItem('mealmap:session:cart') ?? 'null'),
  );
  expect(cartAfterScheduleChoice.data).toHaveLength(2);
  expect(cartAfterScheduleChoice.data[1].scheduledFor).toBe('Available tomorrow');

  const appOrigin = new URL(page.url()).origin;
  const freshContext = await browser.newContext();
  try {
    const freshPage = await freshContext.newPage();
    await freshPage.goto(`${appOrigin}/`);
    await freshPage.getByRole('button', { name: 'Continue as demo' }).click();
    await freshPage.getByRole('textbox', { name: 'Fictional demo name' }).fill('Fresh Session');
    await freshPage.getByRole('button', { name: 'Continue to location selection' }).click();
    await freshPage.getByRole('radio', { name: 'Chennai (TN)' }).check();
    await freshPage.getByRole('button', { name: 'Continue with this location' }).click();
    await freshPage.getByRole('button', { name: 'Order history' }).click();
    await expect(
      freshPage.getByText('No demo orders yet'),
    ).toBeVisible();
  } finally {
    await freshContext.close();
  }
});
