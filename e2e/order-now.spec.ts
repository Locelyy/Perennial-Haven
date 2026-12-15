import { expect, open, test } from './fixtures';

const FIXED_PRICE = ['Whisper', 'Bloom', 'Blossom', 'Petite', 'Single'];
const BY_MESSAGE = ['Custom Size', 'Korean Style', 'Bag O’ Joy', 'Bloombox', 'Flower Lei'];

test('fixed-price items go to checkout; the rest open the message flow', async ({ page }) => {
  await open(page, '/collections');
  for (const name of FIXED_PRICE) {
    const link = page.getByRole('link', { name: `Order Now: ${name}`, exact: true });
    await expect(link).toHaveAttribute('href', `/checkout/${name.toLowerCase()}`);
  }
  for (const name of BY_MESSAGE) {
    const link = page.getByRole('link', { name: `Order Now: ${name} (copies an order message and opens Linktree in a new tab)` });
    await expect(link).toHaveAttribute('href', 'https://linktr.ee/PerennialHaven');
    await expect(link).toHaveAttribute('target', '_blank');
  }
});

test('Order Now on the detail and 3D pages opens checkout', async ({ page }) => {
  await open(page, '/collections/bloom');
  await page.getByRole('link', { name: 'Order Now: Bloom', exact: true }).click();
  await expect(page).toHaveURL('/checkout/bloom');
  await expect(page.getByRole('button', { name: 'Pay Rp250.000' })).toBeVisible();

  await open(page, '/3d/single');
  await page.getByRole('link', { name: 'Order Now: Single', exact: true }).click();
  await expect(page).toHaveURL('/checkout/single');
  await expect(page.getByRole('button', { name: 'Pay Rp15.000' })).toBeVisible();
});

test('a made-to-order item copies an order message and opens Linktree', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, '/collections/bag-o-joy');
  const [linktree] = await Promise.all([
    context.waitForEvent('page'),
    page.getByRole('link', { name: /^Order Now: Bag O’ Joy/ }).first().click(),
  ]);
  await expect(linktree).toHaveURL('https://linktr.ee/PerennialHaven');
  await linktree.close();

  await expect(page.getByRole('status').filter({ hasText: 'Order message copied' })).toBeVisible();
  const message = await page.evaluate(() => navigator.clipboard.readText());
  expect(message).toBe(
    "Hi PerennialHaven! I'd like to order the Bag O’ Joy, priced from Rp100.000. Could you tell me the options and the next steps? Thank you!",
  );
});

test('a price-on-request item asks for the price in its message', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, '/collections/korean-style');
  const [linktree] = await Promise.all([
    context.waitForEvent('page'),
    page.getByRole('link', { name: /^Order Now: Korean Style/ }).first().click(),
  ]);
  await linktree.close();
  const message = await page.evaluate(() => navigator.clipboard.readText());
  expect(message).toBe(
    "Hi PerennialHaven! I'd like to order the Korean Style. Could you let me know the price and the next steps? Thank you!",
  );
});
