import type { Page } from '@playwright/test';
import { ORDER_ID, expect, fakeContact, fakePaymentStatus, open, test } from './fixtures';

const send = (page: Page) => page.getByRole('button', { name: 'Send message' });

async function fillMessage(page: Page) {
  await page.getByLabel('Name', { exact: true }).fill('Budi');
  await page.getByLabel('Email or WhatsApp number').fill('0812 3456 7890');
  await page.getByLabel('What is it about?').selectOption('payment');
  await page.getByLabel('Message', { exact: true }).fill('Can I pick up at Waru on Sunday?');
}

test.describe('common questions', () => {
  test('open and close, and answer from what the site does', async ({ page }) => {
    await open(page, '/contact');
    const pay = page.locator('details', { hasText: 'How can I pay?' });
    await expect(pay.getByText('Midtrans', { exact: false })).toBeHidden();
    await pay.locator('summary').click();
    await expect(pay.getByText(/paid through Midtrans/)).toBeVisible();
    await pay.locator('summary').click();
    await expect(pay.getByText(/paid through Midtrans/)).toBeHidden();

    const pickUp = page.locator('details', { hasText: 'Where do I pick up my order?' });
    await pickUp.locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect(pickUp.getByRole('listitem')).toHaveText(['Ruko Natura Square E.30', 'ITS Surabaya (Monday–Thursday only)', 'Waru']);
  });

  test('offer the Linktree page as another way to reach the studio', async ({ page }) => {
    await open(page, '/contact');
    await expect(page.getByRole('link', { name: /linktr\.ee\/PerennialHaven/ })).toHaveAttribute(
      'href',
      'https://linktr.ee/PerennialHaven',
    );
  });
});

test.describe('contact form', () => {
  test('an empty message shows each problem and focuses the first one, without sending', async ({ page }) => {
    const requests = await fakeContact(page);
    await open(page, '/contact');
    await send(page).click();

    const name = page.getByLabel('Name', { exact: true });
    await expect(name).toBeFocused();
    await expect(name).toHaveAccessibleDescription('Enter your name.');
    for (const problem of [
      'Enter an email address or WhatsApp number we can reply to.',
      'Choose what your message is about.',
      'Write your message.',
    ]) {
      await expect(page.getByText(problem)).toBeVisible();
    }
    expect(requests).toHaveLength(0);
  });

  test('a mistyped order number is refused', async ({ page }) => {
    await open(page, '/contact');
    await fillMessage(page);
    await page.getByLabel(/^Order number/).fill('12345');
    await send(page).click();
    await expect(page.getByLabel(/^Order number/)).toBeFocused();
    await expect(page.getByText('Order numbers start with PH-, such as PH-MJ5Z3K1A-1X9QF2.')).toBeVisible();
  });

  test('sends the message and says where the reply will go', async ({ page }) => {
    const requests = await fakeContact(page);
    await open(page, '/contact');
    await fillMessage(page);
    await send(page).click();

    const done = page.getByRole('heading', { name: 'Message sent' });
    await expect(done).toBeFocused();
    await expect(page.getByText('Thank you, Budi. We’ll reply to 0812 3456 7890.')).toBeVisible();
    expect(requests).toEqual([
      {
        name: 'Budi',
        replyTo: '0812 3456 7890',
        topic: 'payment',
        orderId: '',
        message: 'Can I pick up at Waru on Sunday?',
        website: '',
      },
    ]);

    await page.getByRole('button', { name: 'Send another message' }).click();
    await expect(page.getByLabel('Name', { exact: true })).toHaveValue('');
    await expect(page.getByLabel('Message', { exact: true })).toHaveValue('');
  });

  test('a link with an order number fills it in, and ignores anything else', async ({ page }) => {
    await open(page, `/contact?order=${ORDER_ID.toLowerCase()}`);
    await expect(page.getByLabel(/^Order number/)).toHaveValue(ORDER_ID);
    await expect(page.getByLabel('What is it about?')).toHaveValue('order');

    await open(page, '/contact?order=<script>');
    await expect(page.getByLabel(/^Order number/)).toHaveValue('');
  });

  test('the order page’s Contact us link brings the order number along', async ({ page }) => {
    await fakePaymentStatus(page, [{ body: { orderId: ORDER_ID, state: 'paid', amount: 150000, paymentType: 'qris' } }]);
    await open(page, `/order/status?order_id=${ORDER_ID}`);
    await expect(page.locator('h1')).toHaveText('Payment received');
    await page.getByRole('link', { name: 'Contact us' }).click();
    await expect(page).toHaveURL(`/contact?order=${ORDER_ID}`);
    await expect(page.getByLabel(/^Order number/)).toHaveValue(ORDER_ID);
  });

  test.describe('when the server refuses', () => {
    test.use({ ignoreConsole: /status of 503/ });

    test('keeps the message so it can be sent again', async ({ page }) => {
      await fakeContact(page, {
        status: 503,
        body: { error: 'Your message couldn’t be sent right now. Please try again in a moment, or reach us through our links page.' },
      });
      await open(page, '/contact');
      await fillMessage(page);
      await send(page).click();
      await expect(page.getByRole('alert')).toContainText('Your message couldn’t be sent right now.');
      await expect(page.getByLabel('Message', { exact: true })).toHaveValue('Can I pick up at Waru on Sunday?');
      await expect(send(page)).toBeEnabled();
    });
  });
});
