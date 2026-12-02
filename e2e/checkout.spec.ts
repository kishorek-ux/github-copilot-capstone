import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function enterDiscovery(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continue as demo' }).click();
  await page.getByRole('textbox', { name: 'Fictional demo name' }).fill('Checkout Demo');
  await page.getByRole('button', { name: 'Continue to location selection' }).click();
  await page.getByRole('radio', { name: 'Chennai (TN)' }).check();
  await page.getByRole('button', { name: 'Continue with this location' }).click();
  await expect(page.getByRole('heading', { name: 'Restaurants and menus' })).toBeVisible();
}

async function addMasalaDosa(page: Page, restaurantName: string) {
  await page.getByRole('button', { name: `View menu for ${restaurantName}` }).click();
  const menu = page.getByRole('region', { name: `Menu for ${restaurantName}` });
  await menu
    .getByRole('article', { name: 'Menu item: Masala Dosa' })
    .getByRole('button', {
      name: `Add to cart: Masala Dosa from ${restaurantName}`,
    })
    .click();
}

test('failure leaves cart and orders unchanged; success saves eligible lines and retains blocked lines', async ({
  browser,
  page,
}) => {
  await enterDiscovery(page);
  const appOrigin = new URL(page.url()).origin;
  const nonAppRequests: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).origin !== appOrigin) {
      nonAppRequests.push(request.url());
    }
  });
  await addMasalaDosa(page, 'Amma Kitchen');
  await page.getByRole('button', { name: 'Back to restaurants' }).click();
  await addMasalaDosa(page, 'Idli House');

  const cartBeforeFailure = await page.evaluate(() =>
    JSON.parse(window.sessionStorage.getItem('mealmap:session:cart') ?? 'null'),
  );
  const cart = page.getByRole('region', { name: 'Your cart' });
  await cart.getByRole('button', { name: 'Continue to checkout' }).click();

  const checkout = page.getByRole('region', { name: 'Review your order' });
  await expect(checkout.getByText('Selected sample city: Chennai')).toBeVisible();
  await expect(checkout.getByText('Item subtotal')).toBeVisible();
  await expect(checkout.getByText('Delivery fee (1%)')).toBeVisible();
  await expect(checkout.getByText('Tax (2.5%)')).toBeVisible();
  await expect(checkout.getByText('Final total')).toBeVisible();
  await expect(checkout.getByText('₹124.20')).toBeVisible();
  await expect(checkout.getByText(/Do not enter a real address/i)).toBeVisible();
  await expect(checkout.getByText(/never transmitted/i)).toBeVisible();
  await expect(checkout.getByLabel('Card number')).toHaveCount(0);

  await checkout.getByRole('button', { name: 'Submit simulated outcome' }).click();
  await expect(checkout.getByRole('alert')).toContainText(
    'Enter fictional house/building and street/locality values to continue.',
  );
  await checkout
    .getByRole('textbox', { name: 'Fictional house/building' })
    .fill('  Demo Building 12  ');
  await checkout
    .getByRole('textbox', { name: 'Fictional street/locality' })
    .fill('  Sample Locality  ');
  await checkout.getByRole('radio', { name: 'Failure' }).check();
  await checkout.getByRole('button', { name: 'Submit simulated outcome' }).click();

  await expect(checkout.getByRole('alert')).toHaveText(
    'Payment failed. Your cart is unchanged. You can try again.',
  );
  const cartAfterFailure = await page.evaluate(() =>
    JSON.parse(window.sessionStorage.getItem('mealmap:session:cart') ?? 'null'),
  );
  expect(cartAfterFailure).toEqual(cartBeforeFailure);
  expect(await page.evaluate(() => window.sessionStorage.getItem('mealmap:session:orders'))).toBeNull();
  expect(
    await page.evaluate(() =>
      Array.from({ length: window.sessionStorage.length }, (_, index) =>
        window.sessionStorage.getItem(window.sessionStorage.key(index) ?? ''),
      ).join(' '),
    ),
  ).not.toContain('Demo Building 12');

  await checkout.getByRole('radio', { name: 'Success' }).check();
  await checkout.getByRole('button', { name: 'Submit simulated outcome' }).click();
  await expect(
    checkout.getByRole('heading', { name: 'Simulated order confirmed' }),
  ).toBeVisible();

  const storedOrders = await page.evaluate(() =>
    JSON.parse(window.sessionStorage.getItem('mealmap:session:orders') ?? 'null'),
  );
  expect(storedOrders.data).toHaveLength(1);
  expect(storedOrders.data[0]).toMatchObject({
    simulated: true,
    lines: [{ quantity: 1 }],
    address: {
      houseOrBuilding: 'Demo Building 12',
      streetOrLocality: 'Sample Locality',
      city: 'Chennai',
    },
    subtotalPaise: 12_000,
    deliveryFeePaise: 120,
    taxPaise: 300,
    totalPaise: 12_420,
  });
  const cartAfterSuccess = await page.evaluate(() =>
    JSON.parse(window.sessionStorage.getItem('mealmap:session:cart') ?? 'null'),
  );
  expect(cartAfterSuccess.data).toHaveLength(1);
  expect(cartAfterFailure.data).toContainEqual(cartAfterSuccess.data[0]);
  expect(cartAfterSuccess.data[0].restaurantId).not.toBe(
    storedOrders.data[0].lines[0].restaurantId,
  );

  await checkout.getByRole('button', { name: 'Back to cart' }).click();
  const remainingCart = page.getByRole('region', { name: 'Your cart' });
  await expect(remainingCart.getByText('Idli House')).toBeVisible();
  await expect(
    remainingCart.getByRole('button', { name: 'Continue to checkout' }),
  ).toHaveCount(0);
  expect(nonAppRequests).toEqual([]);

  const freshContext = await browser.newContext();
  try {
    const freshPage = await freshContext.newPage();
    await freshPage.goto(`${appOrigin}/`);
    expect(
      await freshPage.evaluate(() =>
        window.sessionStorage.getItem('mealmap:session:orders'),
      ),
    ).toBeNull();
  } finally {
    await freshContext.close();
  }
});
