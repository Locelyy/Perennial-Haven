import { expect, open, test } from './fixtures';

const SECTIONS = [
  { name: 'Collections', path: '/collections', h1: 'Collections' },
  { name: '3D Experience', path: '/3d', h1: '3D View: Whisper' },
  { name: 'Gallery', path: '/gallery', h1: 'Gallery' },
  { name: 'Reviews', path: '/reviews', h1: 'Reviews' },
  { name: 'About', path: '/about', h1: 'About PerennialHaven' },
  { name: 'Contact', path: '/contact', h1: 'Help & Contact' },
  { name: 'Home', path: '/', h1: 'PerennialHaven' },
];

test('desktop navigation reaches every section and marks the current one', async ({ page, isMobile }) => {
  test.skip(isMobile, 'The desktop navigation is hidden on phones.');
  await open(page, '/');
  const nav = page.getByRole('navigation', { name: 'Primary navigation' });
  for (const section of SECTIONS) {
    await nav.getByRole('link', { name: section.name, exact: true }).click();
    await expect(page).toHaveURL(section.path);
    await expect(page.locator('h1')).toHaveText(section.h1);
    await expect(nav.getByRole('link', { name: section.name, exact: true })).toHaveAttribute('aria-current', 'page');
  }
});

test('mobile menu opens, closes with Escape and after choosing a page', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'The menu button only shows on small screens.');
  await open(page, '/collections');
  const menu = page.getByRole('navigation', { name: 'Mobile navigation' });
  await expect(menu).toBeHidden();

  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(menu).toBeVisible();
  await expect(page.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true');

  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();

  for (const section of SECTIONS) {
    await page.getByRole('button', { name: 'Open menu' }).click();
    await menu.getByRole('link', { name: section.name, exact: true }).click();
    await expect(page).toHaveURL(section.path);
    await expect(page.locator('h1')).toHaveText(section.h1);
    await expect(menu).toBeHidden();
  }
});

test('logo and footer links work', async ({ page }) => {
  await open(page, '/about');
  await page.getByRole('link', { name: 'PerennialHaven home' }).click();
  await expect(page).toHaveURL('/');

  const footer = page.getByRole('navigation', { name: 'Footer navigation' });
  for (const section of SECTIONS) {
    await footer.getByRole('link', { name: section.name, exact: true }).click();
    await expect(page).toHaveURL(section.path);
    await expect(page.locator('h1')).toHaveText(section.h1);
  }
});

test('a new page starts at the top', async ({ page }) => {
  await open(page, '/gallery');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await page.getByRole('navigation', { name: 'Footer navigation' }).getByRole('link', { name: 'About' }).click();
  await expect(page.locator('h1')).toHaveText('About PerennialHaven');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test('skip link moves keyboard focus to the main content', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Keyboard navigation.');
  await open(page, '/collections');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();
});

test('header turns solid once the home page scrolls', async ({ page }) => {
  await open(page, '/');
  const header = page.locator('header');
  await expect(header).toHaveAttribute('data-nav-mode', 'overlay');
  await page.evaluate(() => window.scrollTo(0, 600));
  await expect(header).toHaveAttribute('data-nav-mode', 'solid');
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(header).toHaveAttribute('data-nav-mode', 'overlay');
});

test('home page links lead to the right places', async ({ page }) => {
  await open(page, '/');
  await page.getByRole('link', { name: 'Explore Collection' }).first().click();
  await expect(page).toHaveURL('/collections');

  await open(page, '/');
  await page.getByRole('link', { name: 'View Gift', exact: true }).click();
  await expect(page).toHaveURL('/collections?category=gift');
  await expect(page.getByRole('button', { name: /^Gift/ })).toHaveAttribute('aria-pressed', 'true');

  await open(page, '/');
  await page.getByRole('link', { name: 'View Full Gallery' }).click();
  await expect(page).toHaveURL('/gallery');

  await open(page, '/');
  await page.getByRole('link', { name: 'Read About' }).click();
  await expect(page).toHaveURL('/about');
});

test('the not-found page offers a way back', async ({ page }) => {
  await open(page, '/no-such-page');
  await page.getByRole('link', { name: 'Explore Collection' }).click();
  await expect(page).toHaveURL('/collections');
  await open(page, '/no-such-page');
  await page.getByRole('link', { name: 'Return Home' }).click();
  await expect(page).toHaveURL('/');
});
