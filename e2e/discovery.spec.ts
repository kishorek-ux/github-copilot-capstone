import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const sampleCities = [
  'Chennai',
  'Bengaluru',
  'Hyderabad',
  'Kochi',
  'Thiruvananthapuram',
  'Coimbatore',
  'Madurai',
  'Mysuru',
  'Visakhapatnam',
  'Vijayawada',
];

async function enterDiscovery(page: Page, city: string) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continue as demo' }).click();
  await page.getByRole('textbox', { name: 'Fictional demo name' }).fill('Discovery Demo');
  await page.getByRole('button', { name: 'Continue to location selection' }).click();
  await page.getByRole('radio', { name: new RegExp(`^${city} \\(`) }).check();
  await page.getByRole('button', { name: 'Continue with this location' }).click();
  await expect(page.getByRole('heading', { name: 'Restaurants and menus' })).toBeVisible();
}

async function resetSession(page: Page) {
  await page.goto('/');
  await page.evaluate(() => window.sessionStorage.clear());
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Welcome to MealMap' })).toBeVisible();
}

test('toggles restaurant favorites and retains them only in the session', async ({ page, browser }) => {
  await enterDiscovery(page, 'Chennai');
  const favorite = page.getByRole('button', { name: 'Favorite Amma Kitchen' });
  const other = page.getByRole('button', { name: 'Favorite Idli House' });

  await expect(favorite).toHaveAttribute('aria-pressed', 'false');
  await favorite.click();
  await expect(favorite).toHaveAttribute('aria-pressed', 'true');
  await expect(other).toHaveAttribute('aria-pressed', 'false');
  await page.reload();
  await expect(favorite).toHaveAttribute('aria-pressed', 'true');
  await favorite.click();
  await expect(favorite).toHaveAttribute('aria-pressed', 'false');
  await favorite.click();

  const freshContext = await browser.newContext();
  try {
    const freshPage = await freshContext.newPage();
    await enterDiscovery(freshPage, 'Chennai');
    await expect(freshPage.getByRole('button', { name: 'Favorite Amma Kitchen' }))
      .toHaveAttribute('aria-pressed', 'false');
  } finally {
    await freshContext.close();
  }
});

test('shows exactly ten restaurants and the shared fifteen-item menu in every sample location', async ({
  page,
}) => {
  test.setTimeout(60_000);

  for (const [index, city] of sampleCities.entries()) {
    if (index > 0) {
      await resetSession(page);
    }
    await enterDiscovery(page, city);

    await expect(
      page.getByRole('region', { name: `Restaurants in ${city}` }).getByRole('article'),
    ).toHaveCount(10);
    await expect(
      page.getByRole('region', { name: 'Menu items' }).getByRole('article'),
    ).toHaveCount(15);
  }
});

test('supports keyboard search with clearly labelled restaurant and menu results', async ({
  page,
}) => {
  await enterDiscovery(page, 'Chennai');
  const search = page.getByRole('searchbox');
  await expect(page.getByRole('heading', { name: 'Restaurants and menus' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Edit profile' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'View cart (0 items)' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Order history' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(search).toBeFocused();
  await page.keyboard.type('Dosa');

  const restaurantRegion = page.getByRole('region', { name: 'Restaurants in Chennai' });
  const menuRegion = page.getByRole('region', { name: 'Menu items' });
  await expect(restaurantRegion.getByRole('article')).toHaveCount(1);
  await expect(restaurantRegion.getByText('Dosa Corner', { exact: true })).toBeVisible();
  await expect(restaurantRegion.getByText('Restaurant', { exact: true })).toBeVisible();
  await expect(menuRegion.getByRole('article')).toHaveCount(2);
  await expect(menuRegion.getByText('Menu item', { exact: true })).toHaveCount(2);

  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
      bodyWidth: document.body.scrollWidth,
    }));
    expect(dimensions.documentWidth, `document overflow at ${width}px`).toBeLessThanOrEqual(
      dimensions.viewportWidth,
    );
    expect(dimensions.bodyWidth, `body overflow at ${width}px`).toBeLessThanOrEqual(
      dimensions.viewportWidth,
    );
  }
});

test('filters and sorts menu items and opens a separate accessible restaurant detail', async ({
  page,
}) => {
  await enterDiscovery(page, 'Chennai');
  const menuRegion = page.getByRole('region', { name: 'Menu items' });
  await page.getByLabel('Filter menu items').selectOption('non-vegetarian');
  await expect(menuRegion.getByRole('article')).toHaveCount(2);
  await expect(menuRegion.getByRole('article', { name: 'Menu item: Chicken Biryani' })).toBeVisible();
  await expect(menuRegion.getByRole('article', { name: 'Menu item: Chicken Curry' })).toBeVisible();

  await page.getByLabel('Filter menu items').selectOption('all');
  await page.getByLabel('Sort menu items').selectOption('price-low-to-high');
  await expect(menuRegion.getByRole('article').first().locator('h3')).toHaveText('Filter Coffee');
  await expect(menuRegion.getByRole('article').last().locator('h3')).toHaveText('Chicken Biryani');
  await page.getByLabel('Sort menu items').selectOption('price-high-to-low');
  await expect(menuRegion.getByRole('article').first().locator('h3')).toHaveText('Chicken Biryani');
  await expect(menuRegion.getByRole('article').last().locator('h3')).toHaveText('Filter Coffee');

  await page.getByRole('button', { name: 'View menu for Amma Kitchen' }).click();
  const restaurantMenu = page.getByRole('region', { name: 'Menu for Amma Kitchen' });
  await expect(restaurantMenu.getByRole('article')).toHaveCount(15);
  await expect(page.getByRole('heading', { name: 'Amma Kitchen', level: 2 })).toBeFocused();
  await expect(page.getByRole('region', { name: 'Restaurants in Chennai' })).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Menu items' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Back to restaurants' }).click();
  await expect(page.getByRole('button', { name: 'View menu for Amma Kitchen' })).toBeFocused();
  await page.getByRole('button', { name: 'View menu for Idli House' }).click();
  await expect(page.getByRole('heading', { name: 'Idli House', level: 2 })).toBeFocused();
});

test('sorts a restaurant menu using the keyboard and shares the selected order', async ({ page }) => {
  await enterDiscovery(page, 'Chennai');
  const toggle = page.getByRole('button', { name: 'View menu for Amma Kitchen' });
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Amma Kitchen', level: 2 })).toBeFocused();
  const menu = page.getByRole('region', { name: 'Menu for Amma Kitchen' });
  const sort = page.getByRole('combobox', { name: 'Sort menu for Amma Kitchen' });
  const globalSort = page.getByRole('combobox', { name: 'Sort menu items' });

  await expect(sort).toHaveValue('popular-first');
  await page.keyboard.press('Tab');
  await expect(sort).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(sort).toHaveValue('price-low-to-high');
  await expect(globalSort).toHaveValue('price-low-to-high');
  await expect(menu.getByRole('article').first()).toHaveAccessibleName('Menu item: Filter Coffee');
  await page.keyboard.press('ArrowDown');
  await expect(sort).toHaveValue('price-high-to-low');
  await expect(globalSort).toHaveValue('price-high-to-low');
  await expect(menu.getByRole('article').first()).toHaveAccessibleName('Menu item: Chicken Biryani');
  const addItem = menu.getByRole('button', {
    name: 'Add to cart: Chicken Biryani from Amma Kitchen',
  });
  await addItem.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('link', { name: 'View cart (1 item)' })).toBeVisible();

  await page.getByRole('button', { name: 'Back to restaurants' }).focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toBeFocused();
  await toggle.press('Enter');
  await expect(page.getByRole('heading', { name: 'Amma Kitchen', level: 2 })).toBeFocused();
  await page.getByRole('button', { name: 'Back to restaurants' }).focus();
  await page.keyboard.press('Enter');
  const secondToggle = page.getByRole('button', { name: 'View menu for Idli House' });
  await secondToggle.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Idli House', level: 2 })).toBeFocused();
});

for (const width of [375, 1280]) {
  test(`navigates restaurant details using only the keyboard at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await enterDiscovery(page, 'Chennai');

    const first = page.getByRole('button', { name: 'View menu for Amma Kitchen' });
    for (let count = 0; count < 100 && !(await first.evaluate((element) => element === document.activeElement)); count += 1) {
      await page.keyboard.press('Tab');
    }
    await expect(first).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Amma Kitchen', level: 2 })).toBeFocused();
    await expect(page.getByRole('region', { name: 'Menu for Amma Kitchen' })).toBeVisible();

    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('button', { name: 'Back to restaurants' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(first).toBeFocused();

    const second = page.getByRole('button', { name: 'View menu for Idli House' });
    for (let count = 0; count < 100 && !(await second.evaluate((element) => element === document.activeElement)); count += 1) {
      await page.keyboard.press('Tab');
    }
    await expect(second).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Idli House', level: 2 })).toBeFocused();
    await expect(page.getByRole('region', { name: 'Menu for Idli House' })).toBeVisible();
  });
}

test('keeps the dedicated detail layout within mobile and desktop widths', async ({ page }) => {
  await enterDiscovery(page, 'Chennai');
  await page.getByRole('button', { name: 'View menu for Amma Kitchen' }).click();

  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
      bodyWidth: document.body.scrollWidth,
    }));
    expect(dimensions.documentWidth, `detail overflow at ${width}px`).toBeLessThanOrEqual(
      dimensions.viewportWidth,
    );
    expect(dimensions.bodyWidth, `detail body overflow at ${width}px`).toBeLessThanOrEqual(
      dimensions.viewportWidth,
    );
  }
});

test('search results do not include restaurants from another location', async ({ page }) => {
  await enterDiscovery(page, 'Bengaluru');
  await page.getByRole('searchbox').fill('Amma Kitchen');

  await expect(
    page.getByRole('region', { name: 'Restaurants and menus' }).getByRole('status'),
  ).toContainText('No results found');
  await expect(
    page.getByText('No restaurants or menu items in Bengaluru match “Amma Kitchen”. Try another search.'),
  ).toBeVisible();
});

test('shows an accessible fallback when a local menu image fails', async ({ page }) => {
  let blockedImageRequest = false;
  await page.route('**/*', async (route) => {
    const path = decodeURIComponent(new URL(route.request().url()).pathname);
    if (path.includes('Crispy Masala Dosa Thali')) {
      blockedImageRequest = true;
      await route.abort();
      return;
    }
    await route.continue();
  });
  await enterDiscovery(page, 'Chennai');

  await page.getByRole('article', { name: 'Menu item: Masala Dosa' }).scrollIntoViewIfNeeded();
  await expect.poll(() => blockedImageRequest).toBe(true);
  await expect(
    page.getByRole('img', { name: 'Image unavailable: Masala Dosa' }),
  ).toBeVisible();
});
