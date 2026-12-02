import { expect, test } from '@playwright/test';

test('keyboard users can enter a fictional name and choose a required sample location', async ({
  page,
}) => {
  await page.goto('/');

  const continueAsDemo = page.getByRole('button', { name: 'Continue as demo' });
  for (let tab = 0; tab < 5; tab += 1) {
    await page.keyboard.press('Tab');
  }
  await expect(continueAsDemo).toBeFocused();
  await page.keyboard.press('Enter');

  const nameHeading = page.getByRole('heading', { name: 'Enter a demo name' });
  await expect(nameHeading).toBeFocused();
  const nameInput = page.getByRole('textbox', { name: 'Fictional demo name' });
  await page.keyboard.press('Tab');
  await expect(nameInput).toBeFocused();
  await page.keyboard.type('  Keyboard Demo  ');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Back' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Continue to location selection' })).toBeFocused();
  await page.keyboard.press('Enter');

  const locationHeading = page.getByRole('heading', {
    name: 'Where would you like to browse?',
  });
  await expect(locationHeading).toBeFocused();
  const locations = page.getByRole('radio');
  await expect(locations).toHaveCount(10);
  expect(
    await locations.evaluateAll((items) =>
      items.map((item) => (item as HTMLInputElement).value),
    ),
  ).toEqual([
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
  ]);
  const continueWithLocation = page.getByRole('button', {
    name: 'Continue with this location',
  });
  await expect(continueWithLocation).toBeDisabled();

  const chennai = page.getByRole('radio', { name: 'Chennai (TN)' });
  await page.keyboard.press('Tab');
  await expect(chennai).toBeFocused();
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Back' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(continueWithLocation).toBeFocused();
  await expect(continueWithLocation).toBeEnabled();
  await page.keyboard.press('Enter');

  await expect(page.getByRole('heading', { name: 'Restaurants and menus' })).toBeVisible();
  await expect(page.getByText('Keyboard Demo')).toBeVisible();
  await expect(page.getByText('Your location: Chennai')).toBeVisible();
  expect(
    await page.evaluate(() => {
      const envelope = sessionStorage.getItem('mealmap:session:profile');
      return envelope ? JSON.parse(envelope).data : null;
    }),
  ).toEqual({ displayName: 'Keyboard Demo', selectedCity: 'Chennai' });
  await expect(page.locator('input[type="email"], input[type="password"]')).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Restaurants and menus' })).toBeVisible();
  await expect(page.getByText('Keyboard Demo')).toBeVisible();
});

test('a fresh browser session starts at the demo welcome step', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Welcome to MealMap' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue as demo' })).toBeVisible();
  await expect(page.getByText(/lost when it ends/i)).toBeVisible();
});
