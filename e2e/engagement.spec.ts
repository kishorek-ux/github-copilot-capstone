import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function enterDiscovery(page: Page) {
  await page.goto('/');
  const appOrigin = new URL(page.url()).origin;
  const nonAppRequests: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).origin !== appOrigin) {
      nonAppRequests.push(request.url());
    }
  });
  await page.getByRole('button', { name: 'Continue as demo' }).click();
  await page.getByRole('textbox', { name: 'Fictional demo name' }).fill('Engagement Demo');
  await page.getByRole('button', { name: 'Continue to location selection' }).click();
  await page.getByRole('radio', { name: 'Chennai (TN)' }).check();
  await page.getByRole('button', { name: 'Continue with this location' }).click();
  await expect(page.getByRole('heading', { name: 'Restaurants and menus' })).toBeVisible();
  return nonAppRequests;
}

test('item reactions, optional feedback, and Web Share are session-local', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'share', {
      configurable: true,
      value: async (data: { title?: string }) => {
        document.documentElement.dataset.lastSharedTitle = data.title ?? '';
      },
    });
  });

  const nonAppRequests = await enterDiscovery(page);
  const menu = page.getByRole('region', { name: 'Menu items' });
  const item = menu.getByRole('article', { name: 'Menu item: Masala Dosa' });
  const like = item.getByRole('button', { name: 'Like', exact: true });
  const dislike = item.getByRole('button', { name: 'Dislike' });
  const clear = item.getByRole('button', { name: 'Clear reaction' });

  await like.click();
  await expect(like).toHaveAttribute('aria-pressed', 'true');
  await dislike.click();
  await expect(dislike).toHaveAttribute('aria-pressed', 'true');
  await clear.click();
  await expect(clear).toHaveAttribute('aria-pressed', 'true');

  await item.getByText('Rate or leave feedback for Masala Dosa').click();
  await item.getByRole('radio', { name: '4 stars' }).check();
  await item.getByLabel('Optional comment').fill('Fictional sample comment');
  await item.getByRole('button', { name: 'Save feedback for Masala Dosa' }).click();
  const savedFeedback = item.locator('.engagement-saved-feedback');
  await expect(savedFeedback).toContainText('Saved rating: 4 of 5 stars');
  await expect(savedFeedback).toContainText('Fictional sample comment');

  await item.getByRole('button', { name: 'Share Masala Dosa' }).click();
  await expect(item.getByText('Share sheet opened.')).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.dataset.lastSharedTitle),
  ).toBe('Masala Dosa');
  expect(nonAppRequests).toEqual([]);

  const storedState = await page.evaluate(() => ({
    likes: JSON.parse(window.sessionStorage.getItem('mealmap:session:likes') ?? 'null'),
    feedback: JSON.parse(
      window.sessionStorage.getItem('mealmap:session:feedback') ?? 'null',
    ),
  }));
  expect(storedState.likes.data['masala-dosa']).toBe('cleared');
  expect(storedState.feedback.data['masala-dosa']).toEqual({
    rating: 4,
    comment: 'Fictional sample comment',
  });

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Restaurants and menus' })).toBeVisible();
  const reloadedItem = page
    .getByRole('region', { name: 'Menu items' })
    .getByRole('article', { name: 'Menu item: Masala Dosa' });
  await expect(
    reloadedItem.getByRole('button', { name: 'Clear reaction' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(reloadedItem.locator('.engagement-saved-feedback')).toContainText(
    'Saved rating: 4 of 5 stars',
  );
});

test('copies restaurant share text and link when Web Share is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'share', {
      configurable: true,
      value: undefined,
    });
    Object.defineProperty(Navigator.prototype, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          document.documentElement.dataset.copiedShareText = text;
        },
      },
    });
  });

  const nonAppRequests = await enterDiscovery(page);
  const restaurant = page.getByRole('article', { name: 'Restaurant: Amma Kitchen' });
  await restaurant.getByRole('button', { name: 'Share Amma Kitchen' }).click();
  await expect(restaurant.getByText('Shareable text and link copied.')).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.dataset.copiedShareText),
  ).toContain('MealMap fictional restaurant: Amma Kitchen.');
  expect(nonAppRequests).toEqual([]);
});
