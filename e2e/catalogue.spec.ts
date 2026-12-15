import { expect, open, test } from './fixtures';

const COUNTS = { All: 16, Bouquet: 6, Single: 2, Gift: 8 } as const;

test('category filters update the list, the address and the pressed state', async ({ page }) => {
  await open(page, '/collections');
  const cards = page.locator('main article');
  await expect(cards).toHaveCount(COUNTS.All);

  for (const [label, count] of Object.entries(COUNTS)) {
    const filter = page.getByRole('button', { name: new RegExp(`^${label} \\(${count}\\)$`) });
    await filter.click();
    await expect(filter).toHaveAttribute('aria-pressed', 'true');
    await expect(cards).toHaveCount(count);
    await expect(page.getByText(`Showing ${count} of ${COUNTS.All} items`)).toBeVisible();
    await expect(page).toHaveURL(label === 'All' ? '/collections' : `/collections?category=${label.toLowerCase()}`);
  }
});

test('Back and Forward move between filters', async ({ page }) => {
  await open(page, '/collections');
  await page.getByRole('button', { name: /^Single/ }).click();
  await expect(page.locator('main article')).toHaveCount(COUNTS.Single);
  await page.goBack();
  await expect(page.locator('main article')).toHaveCount(COUNTS.All);
  await page.goForward();
  await expect(page.locator('main article')).toHaveCount(COUNTS.Single);
});

test('an unknown category shows everything', async ({ page }) => {
  await open(page, '/collections?category=unknown');
  await expect(page.locator('main article')).toHaveCount(COUNTS.All);
  await expect(page.getByRole('button', { name: /^All/ })).toHaveAttribute('aria-pressed', 'true');
});

test('a product card leads to its detail page', async ({ page }) => {
  await open(page, '/collections');
  await page.getByRole('link', { name: 'View details for Petite' }).click();
  await expect(page).toHaveURL('/collections/petite');
  await expect(page.locator('h1')).toHaveText('Petite');
  await page.goBack();
  await page.getByRole('heading', { name: 'Bloombox' }).getByRole('link').click();
  await expect(page).toHaveURL('/collections/bloombox');
});

test('product detail shows the catalogue facts and working breadcrumbs', async ({ page }) => {
  await open(page, '/collections/bloom');
  const main = page.locator('main');
  await expect(main.getByText('Rp250.000', { exact: true }).first()).toBeVisible();
  await expect(main.getByText('±45 × 45 cm').first()).toBeVisible();

  const crumbs = page.getByRole('navigation', { name: 'Breadcrumb' });
  await crumbs.getByRole('link', { name: 'Bouquet' }).click();
  await expect(page).toHaveURL('/collections?category=bouquet');
  await expect(page.locator('main article')).toHaveCount(COUNTS.Bouquet);
});

test('photo thumbnails switch the picture, and the choice resets on the next product', async ({ page }) => {
  await open(page, '/collections/cup-and-flower');
  const views = page.getByRole('group', { name: 'Cup & Flower views' }).getByRole('button');
  await expect(views).toHaveCount(2);
  await expect(views.nth(0)).toHaveAttribute('aria-pressed', 'true');

  await views.nth(1).click();
  await expect(views.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('img', { name: 'Pink cup and fresh white chrysanthemum flower gift sets' })).toBeVisible();

  await page.getByRole('heading', { name: 'More in Gift' }).scrollIntoViewIfNeeded();
  await page.getByRole('link', { name: 'View details for Bag O’ Joy' }).click();
  await expect(page.locator('h1')).toHaveText('Bag O’ Joy');
  await expect(page.getByRole('img', { name: 'Bag O’ Joy floral arrangement inside a white gift bag' })).toBeVisible();
});

test('a product with a 3D model switches between 3D and its photo', async ({ page }) => {
  await open(page, '/collections/whisper');
  const views = page.getByRole('group', { name: 'Whisper views' }).getByRole('button');
  await expect(views.first()).toHaveAccessibleName('Show 3D view');
  await expect(page.locator('main canvas')).toHaveCount(1);

  const photo = page.getByRole('img', { name: /^Whisper small fresh flower bouquet/ });
  await views.nth(1).click();
  await expect(photo).toBeVisible();
  await views.nth(0).click();
  await expect(photo).toHaveCount(0);
  await expect(page.getByText('Unable to load 3D model')).toHaveCount(0);
});

test('the gallery shows every photo with a caption', async ({ page }) => {
  await open(page, '/gallery');
  await expect(page.locator('main figure')).toHaveCount(8);
  await expect(page.locator('main figcaption')).toHaveText([
    'Flower Basket',
    'Korean Style',
    'Table Flower Arrangement',
    'Small Bouquet',
    'Hampers Flower Basket',
    'Bridal Bouquet',
    'Cup & Flower',
    'Flower Lei',
  ]);
});

test('the about page lists the studio points and links out', async ({ page }) => {
  await open(page, '/about');
  for (const place of ['Ruko Natura Square E.30', 'ITS Surabaya', 'Waru']) {
    await expect(page.getByText(place, { exact: true })).toBeVisible();
  }
  const contact = page.getByRole('link', { name: /linktr\.ee\/PerennialHaven/ });
  await expect(contact).toHaveAttribute('href', 'https://linktr.ee/PerennialHaven');
  await expect(contact).toHaveAttribute('target', '_blank');
  await expect(page.getByText('Orders are not placed on this website')).toHaveCount(0);
});
