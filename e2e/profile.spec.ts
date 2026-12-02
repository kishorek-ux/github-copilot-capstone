import { expect, test } from '@playwright/test';

test('profile city changes confirm against the cart and update active discovery together', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continue as demo' }).click();
  await page.getByRole('textbox', { name: 'Fictional demo name' }).fill('Profile Demo');
  await page.getByRole('button', { name: 'Continue to location selection' }).click();
  await page.getByRole('radio', { name: 'Chennai (TN)' }).check();
  await page.getByRole('button', { name: 'Continue with this location' }).click();

  await page.getByRole('button', { name: 'View menu for Amma Kitchen' }).click();
  await page
    .getByRole('article', { name: 'Menu item: Masala Dosa' })
    .getByRole('button', { name: 'Add to cart: Masala Dosa from Amma Kitchen' })
    .click();
  await page.getByRole('button', { name: 'Edit profile' }).click();
  await page.getByRole('combobox', { name: 'Selected sample city' }).selectOption('Bengaluru');
  await page.getByRole('button', { name: 'Save profile' }).click();

  const prompt = page.getByRole('region', { name: 'Change sample city to Bengaluru?' });
  await expect(prompt.getByText('1 × Masala Dosa from Amma Kitchen')).toBeVisible();
  await prompt.getByRole('button', { name: 'Cancel city change' }).click();
  await expect(page.getByText('Your location: Chennai')).toBeVisible();
  await expect(page.getByRole('link', { name: 'View cart (1 item)' })).toBeVisible();

  await page.getByRole('combobox', { name: 'Selected sample city' }).selectOption('Bengaluru');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await page
    .getByRole('region', { name: 'Change sample city to Bengaluru?' })
    .getByRole('button', { name: 'Confirm city change and clear cart' })
    .click();

  await expect(page.getByText('Your location: Bengaluru')).toBeVisible();
  await expect(page.getByRole('link', { name: 'View cart (0 items)' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Restaurants in Bengaluru' })).toBeVisible();
  expect(
    await page.evaluate(() => {
      const read = (key: string) => {
        const envelope = sessionStorage.getItem(`mealmap:session:${key}`);
        return envelope ? JSON.parse(envelope).data : null;
      };
      return { profile: read('profile'), cart: read('cart') };
    }),
  ).toEqual({
    profile: {
      displayName: 'Profile Demo',
      selectedCity: 'Bengaluru',
    },
    cart: [],
  });
});
