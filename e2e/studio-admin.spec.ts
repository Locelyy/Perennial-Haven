import type { Page } from '@playwright/test';
import { ADMIN_PASSWORD, expect, fakeAdmin, open, signInToStudio, test } from './fixtures';

const panel = (page: Page, name: 'Messages' | 'Reviews') => page.getByRole('tabpanel', { name: new RegExp(`^${name}`) });
const entries = (page: Page, name: 'Messages' | 'Reviews') => panel(page, name).getByRole('listitem');

test('keeps the admin page out of search results', async ({ page }) => {
  await open(page, '/studio');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  await expect(page.getByLabel('Admin password')).toBeFocused();
});

test.describe('signing in', () => {
  test.use({ ignoreConsole: /status of (401|503)/ });

  test('a wrong password is refused', async ({ page }) => {
    const { requests } = await fakeAdmin(page);
    await signInToStudio(page, 'not the password');
    const password = page.getByLabel('Admin password');
    await expect(password).toHaveAccessibleDescription('That password isn’t right.');
    await expect(password).toBeFocused();
    await expect(page.getByRole('tab')).toHaveCount(0);
    expect(requests[0].authorization).toBe(`Bearer ${encodeURIComponent('not the password')}`);
  });

  test('says when admin access is not set up', async ({ page }) => {
    await fakeAdmin(page, {
      reply: { status: 503, body: { error: 'Admin access isn’t set up yet. Set STUDIO_ADMIN_PASSWORD (at least 12 characters) in Netlify’s environment variables, then redeploy.' } },
    });
    await signInToStudio(page);
    await expect(page.getByRole('alert')).toContainText('Set STUDIO_ADMIN_PASSWORD');
  });

  test('a password change signs the admin out', async ({ page }) => {
    const { state } = await fakeAdmin(page);
    await signInToStudio(page);
    await expect(page.getByRole('tab', { name: /^Messages/ })).toBeVisible();
    state.password = 'a brand new password';
    await page.getByRole('button', { name: 'Refresh' }).click();
    await expect(page.getByText('The admin password has changed. Sign in again with the new one.')).toBeVisible();
    await expect(page.getByLabel('Admin password')).toHaveValue('');
  });
});

test.describe('inbox', () => {
  test('lists messages with reply links, and reviews in their own tab', async ({ page }) => {
    await fakeAdmin(page);
    await signInToStudio(page);

    const messagesTab = page.getByRole('tab', { name: 'Messages (2)' });
    await expect(messagesTab).toHaveAttribute('aria-selected', 'true');
    await expect(entries(page, 'Messages')).toHaveCount(2);
    const budi = entries(page, 'Messages').filter({ hasText: 'Budi' });
    await expect(budi).toContainText('An order I placed');
    await expect(budi).toContainText('PH-TEST123-ABC');
    await expect(budi.getByRole('link', { name: /^Reply on WhatsApp/ })).toHaveAttribute('href', 'https://wa.me/6281234567890');
    await expect(entries(page, 'Messages').filter({ hasText: 'Maya' }).getByRole('link', { name: /^Reply by email/ })).toHaveAttribute(
      'href',
      'mailto:maya@example.com?subject=Your%20message%20to%20PerennialHaven',
    );

    // Arrow keys move between tabs.
    await messagesTab.focus();
    await page.keyboard.press('ArrowRight');
    const reviewsTab = page.getByRole('tab', { name: 'Reviews (5)' });
    await expect(reviewsTab).toBeFocused();
    await expect(reviewsTab).toHaveAttribute('aria-selected', 'true');
    await expect(panel(page, 'Messages')).toBeHidden();
    await expect(entries(page, 'Reviews')).toHaveCount(5);
  });

  test('puts the lowest ratings first on request', async ({ page }) => {
    await fakeAdmin(page);
    await signInToStudio(page);
    await page.getByRole('tab', { name: /^Reviews/ }).click();
    await page.getByRole('button', { name: 'Lowest rating first' }).click();
    await expect(page.getByRole('button', { name: 'Lowest rating first' })).toHaveAttribute('aria-pressed', 'true');
    await expect(entries(page, 'Reviews').getByRole('heading')).toHaveText(['Rina', 'Wulan', 'Dimas', 'Ayu Lestari', 'Sekar']);
  });

  test('deletes a review only after a second confirmation', async ({ page }) => {
    const { requests } = await fakeAdmin(page);
    await signInToStudio(page);
    await page.getByRole('tab', { name: /^Reviews/ }).click();

    await page.getByRole('button', { name: 'Delete review by Rina' }).click();
    const confirm = page.getByRole('group', { name: 'Delete review by Rina?' });
    await expect(confirm.getByRole('button', { name: 'Yes, delete' })).toBeFocused();
    await confirm.getByRole('button', { name: 'Yes, delete' }).click();

    await expect(entries(page, 'Reviews')).toHaveCount(4);
    await expect(panel(page, 'Reviews')).not.toContainText('Rina');
    await expect(page.getByRole('tab', { name: 'Reviews (4)' })).toBeVisible();
    await expect(page.getByRole('status')).toHaveText('Deleted the review by Rina.');
    await expect(panel(page, 'Reviews')).toBeFocused();
    const deletion = requests.find((request) => request.method === 'DELETE');
    expect(deletion?.url.search).toBe('?type=review&id=R-T3-A');
    expect(deletion?.authorization).toBe(`Bearer ${encodeURIComponent(ADMIN_PASSWORD)}`);
  });

  test('Keep cancels a delete', async ({ page }) => {
    const { requests } = await fakeAdmin(page);
    await signInToStudio(page);
    await page.getByRole('button', { name: 'Delete message from Maya' }).click();
    await page.getByRole('button', { name: 'Keep' }).click();
    await expect(page.getByRole('button', { name: 'Delete message from Maya' })).toBeFocused();
    await expect(entries(page, 'Messages')).toHaveCount(2);
    expect(requests.filter((request) => request.method === 'DELETE')).toHaveLength(0);
  });

  test('deletes a message, and sign out forgets the password', async ({ page }) => {
    await fakeAdmin(page);
    await signInToStudio(page);
    await page.getByRole('button', { name: 'Delete message from Budi' }).click();
    await page.getByRole('button', { name: 'Yes, delete' }).click();
    await expect(page.getByRole('tab', { name: 'Messages (1)' })).toBeVisible();

    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page.getByLabel('Admin password')).toHaveValue('');
    await expect(page.getByRole('tab')).toHaveCount(0);
  });
});
