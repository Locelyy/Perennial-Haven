import { expect, test } from './fixtures';

// The rest of the suite runs with reduced motion; these cover the animated experience.
test.use({ reducedMotion: 'no-preference' });

test('the intro screen plays once and leaves the page usable', async ({ page }) => {
  await page.goto('/');
  const intro = page.locator('.animate-intro-exit');
  await expect(intro).toHaveCount(1);
  await expect(intro).toHaveCount(0, { timeout: 15_000 });
  await page.getByRole('link', { name: 'Explore Collection' }).first().click();
  await expect(page).toHaveURL('/collections');
  // In-app navigation doesn't replay it.
  await expect(intro).toHaveCount(0);
});

test('falling petals run, then fade away within five seconds', async ({ page }) => {
  await page.goto('/collections');
  const canvas = page.locator('canvas[aria-hidden="true"].fixed');
  await expect(canvas).toBeVisible();
  // Something is drawn while the petals fall…
  await expect.poll(() => canvasHasInk(page)).toBe(true);
  // …and nothing once they have faded (WCAG 2.2.2: auto-playing motion stops within 5 s).
  await page.waitForTimeout(5500);
  expect(await canvasHasInk(page)).toBe(false);
});

test('sections reveal as they scroll into view', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.animate-intro-exit')).toHaveCount(0, { timeout: 15_000 });
  const gallery = page.getByRole('heading', { name: 'Gallery', level: 2 });
  await gallery.scrollIntoViewIfNeeded();
  await expect
    .poll(() => gallery.evaluate((node) => Number(getComputedStyle(node.closest('.transition-\\[opacity\\,translate\\]')!).opacity)))
    .toBe(1);
});

test('the hero and 3D viewer animate without errors', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-hero-3d] canvas')).toHaveCount(1);
  await page.waitForTimeout(1500);
  await page.goto('/3d/bloom');
  await expect(page.getByRole('button', { name: 'Reset View' })).toBeEnabled({ timeout: 20_000 });
  await page.waitForTimeout(1500);
});

function canvasHasInk(page: import('@playwright/test').Page) {
  return page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('canvas[aria-hidden="true"].fixed');
    const context = canvas?.getContext('2d');
    if (!canvas || !context) {
      return false;
    }
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    for (let index = 3; index < data.length; index += 4) {
      if (data[index] !== 0) {
        return true;
      }
    }
    return false;
  });
}
