import { expect, test } from '@playwright/test';

test('shell fits mobile and desktop widths without horizontal overflow', async ({ page }) => {
  await page.goto('/');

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

test('keyboard navigation exposes a visible focus treatment', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');

  const skipLink = page.getByRole('link', { name: 'Skip to content' });
  await expect(skipLink).toBeFocused();
  await expect
    .poll(() =>
      skipLink.evaluate((element) => ({
        outlineStyle: getComputedStyle(element).outlineStyle,
        outlineWidth: getComputedStyle(element).outlineWidth,
      })),
    )
    .toEqual({ outlineStyle: 'solid', outlineWidth: '3px' });
});

test('reduced motion suppresses non-essential navigation transitions', async ({ page }) => {
  await page.goto('/');
  const navigationLink = page
    .getByRole('navigation', { name: 'Primary navigation' })
    .getByRole('link', { name: 'MealMap', exact: true });

  const regularMotionDuration = await navigationLink.evaluate(
    (element) => getComputedStyle(element).transitionDuration,
  );
  expect(regularMotionDuration).not.toBe('0s');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  const reducedMotionDuration = await navigationLink.evaluate(
    (element) => getComputedStyle(element).transitionDuration,
  );

  expect(reducedMotionDuration).toBe('0s');
});
