import { expect, open, test } from './fixtures';

const MODELS = ['Whisper', 'Bloom', 'Blossom', 'Custom Size', 'Petite', 'Single'];

/** The 3D model finished loading: controls enabled, no error panel. */
async function expectModelReady(page: import('@playwright/test').Page) {
  await expect(page.getByRole('button', { name: 'Reset View' })).toBeEnabled({ timeout: 20_000 });
  await expect(page.getByText('Unable to load 3D model')).toHaveCount(0);
}

test('every arrangement loads in the 3D viewer', async ({ page }) => {
  test.setTimeout(90_000);
  await open(page, '/3d');
  const switcher = page.getByRole('navigation', { name: 'Switch 3D arrangement' });
  await expect(switcher.getByRole('link')).toHaveText(MODELS);
  for (const name of MODELS) {
    await switcher.getByRole('link', { name, exact: true }).click();
    await expect(page.locator('h1')).toHaveText(`3D View: ${name}`);
    await expect(switcher.getByRole('link', { name, exact: true })).toHaveAttribute('aria-current', 'page');
    await expectModelReady(page);
  }
});

test('zoom and reset controls work', async ({ page }) => {
  await open(page, '/3d/bloom');
  await expectModelReady(page);
  await page.getByRole('button', { name: 'Zoom in on 3D model' }).click();
  await page.getByRole('button', { name: 'Zoom out from 3D model' }).click();
  await page.getByRole('button', { name: 'Reset View' }).click();
  await expectModelReady(page);
});

test('fullscreen toggles when the browser allows it', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phone browsers handle fullscreen themselves.');
  await open(page, '/3d/petite');
  await expectModelReady(page);
  const toggle = page.getByRole('button', { name: 'Fullscreen' });
  test.skip((await toggle.count()) === 0, 'Fullscreen API not available here.');
  await toggle.click();
  await expect(page.getByRole('button', { name: 'Exit Fullscreen' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Exit Fullscreen' }).click();
  await expect(page.getByRole('button', { name: 'Fullscreen' })).toHaveAttribute('aria-pressed', 'false');
});

test('size preview shows the bouquet in hands at its catalogue height', async ({ page }) => {
  await open(page, '/3d/whisper');
  await expect(page.getByText('See the arrangement (35 cm tall)')).toBeVisible();
  await page.getByRole('button', { name: 'Show in Hands' }).click();
  await expect(page.getByRole('button', { name: 'Hide Person' })).toHaveAttribute('aria-pressed', 'true');
  await expectModelReady(page);
  await expect(page.getByText(/Person model:/)).toBeVisible();

  const slider = page.getByLabel(/Person height/);
  await slider.fill('190');
  await expect(page.getByText('190 cm', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Hide Person' }).click();
  await expect(page.getByLabel(/Person height/)).toHaveCount(0);
  await expectModelReady(page);
});

test('each bouquet reports the height from its catalogue size', async ({ page }) => {
  const heights: Record<string, number> = { whisper: 35, bloom: 45, blossom: 60, petite: 30, single: 25 };
  for (const [slug, cm] of Object.entries(heights)) {
    await open(page, `/3d/${slug}`);
    await expect(page.getByText(`See the arrangement (${cm} cm tall)`)).toBeVisible();
  }
});

test('an unknown 3D address explains itself', async ({ page }) => {
  await open(page, '/3d/unknown');
  await expect(page.getByRole('heading', { name: 'Arrangement not found' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to Collections' }).click();
  await expect(page).toHaveURL('/collections');
});

test('the 3D page links to the product and back to the collection', async ({ page }) => {
  await open(page, '/3d/single');
  await page.getByRole('link', { name: 'View Details' }).click();
  await expect(page).toHaveURL('/collections/single');
});
