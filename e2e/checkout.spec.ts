import {
  ORDER_ID,
  SNAP_SANDBOX_JS,
  expect,
  fakeCreatePayment,
  fakePaymentStatus,
  fakeSnap,
  fillCheckout,
  futureDate,
  open,
  test,
} from './fixtures';

const payButton = (page: import('@playwright/test').Page) => page.getByRole('button', { name: /^Pay Rp/ });
const statusUrl = `/order/status?order_id=${ORDER_ID}`;
const paid = { body: { orderId: ORDER_ID, state: 'paid', amount: 300000, paymentType: 'qris' } };
const pending = { body: { orderId: ORDER_ID, state: 'pending', amount: 300000, paymentType: 'bank_transfer' } };

test.describe('checkout form', () => {
  test('lists the item and keeps the total in step with the quantity', async ({ page }) => {
    await open(page, '/checkout/whisper');
    await expect(page.getByRole('heading', { name: 'Whisper', level: 2 })).toBeVisible();
    await expect(page.getByText('Rp150.000 each')).toBeVisible();
    await expect(payButton(page)).toHaveText('Pay Rp150.000');
    await page.getByLabel('Quantity').selectOption('3');
    await expect(payButton(page)).toHaveText('Pay Rp450.000');
  });

  test('an empty form shows each problem and focuses the first one, without starting a payment', async ({ page }) => {
    const requests = await fakeCreatePayment(page);
    await open(page, '/checkout/whisper');
    await payButton(page).click();

    const name = page.getByLabel('Name', { exact: true });
    await expect(name).toBeFocused();
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    await expect(name).toHaveAccessibleDescription('Enter your name.');
    for (const message of [
      'Enter a WhatsApp number, such as 0812 3456 7890.',
      'Enter an email address, such as name@example.com.',
      'Choose where to pick up your order.',
      'Choose a pick-up date.',
    ]) {
      await expect(page.getByText(message)).toBeVisible();
    }
    expect(requests).toHaveLength(0);

    await name.fill('Test Buyer');
    await expect(page.getByText('Enter your name.')).toHaveCount(0);
  });

  test('ITS Surabaya only takes Monday to Thursday pick-ups', async ({ page }) => {
    await open(page, '/checkout/petite');
    await fillCheckout(page, { pickup: 'ITS Surabaya', date: futureDate(6) });
    await expect(page.getByText('ITS Surabaya pick-up: Monday–Thursday.')).toBeVisible();
    await payButton(page).click();
    await expect(page.getByText('Pick-up at ITS Surabaya is Monday–Thursday only.')).toBeVisible();
    await expect(page.getByLabel('Pick-up date', { exact: true })).toBeFocused();

    // Choosing another point clears the date problem; Waru takes any day.
    await page.getByRole('radio', { name: /^Waru/ }).check();
    await expect(page.getByText('Pick-up at ITS Surabaya is Monday–Thursday only.')).toHaveCount(0);
  });

  test('past dates and short phone numbers are refused', async ({ page }) => {
    await open(page, '/checkout/single');
    await fillCheckout(page, { date: '2020-01-06' });
    await page.getByLabel('WhatsApp number', { exact: true }).fill('0812');
    await payButton(page).click();
    await expect(page.getByText('Choose today or a later date.')).toBeVisible();
    await expect(page.getByText('Enter a WhatsApp number, such as 0812 3456 7890.')).toBeVisible();
  });

  test('notes are capped and counted', async ({ page }) => {
    await open(page, '/checkout/whisper');
    const notes = page.getByLabel(/^Notes/);
    await notes.fill('x'.repeat(300));
    await expect(notes).toHaveValue('x'.repeat(240));
    await expect(page.getByText('240/240')).toBeVisible();
  });

  test('a made-to-order item explains how to order instead', async ({ page }) => {
    await open(page, '/checkout/custom-size');
    await expect(page.locator('h1')).toHaveText('Custom Size is made to order');
    await expect(page.getByRole('link', { name: /^Order Now: Custom Size/ })).toHaveAttribute(
      'href',
      'https://linktr.ee/PerennialHaven',
    );
    await expect(page.getByRole('button', { name: /^Pay/ })).toHaveCount(0);
  });
});

test.describe('paying', () => {
  test('sends the order, opens Midtrans and lands on a paid order page', async ({ page }) => {
    const requests = await fakeCreatePayment(page);
    await fakeSnap(page, ['success']);
    await fakePaymentStatus(page, [paid]);
    await open(page, '/checkout/whisper');
    await page.getByLabel('Quantity').selectOption('2');
    await fillCheckout(page, { pickup: 'ITS Surabaya', date: futureDate(1) });
    await page.getByLabel(/^Notes/).fill('Pink shade, card: Happy birthday!');
    await payButton(page).click();

    await expect(page).toHaveURL(statusUrl);
    await expect(page.locator('h1')).toHaveText('Payment received');
    expect(requests).toEqual([
      {
        slug: 'whisper',
        quantity: 2,
        name: 'Test Buyer',
        phone: '081234567890',
        email: 'buyer@example.com',
        pickupLocation: 'ITS Surabaya',
        pickupDate: futureDate(1),
        notes: 'Pink shade, card: Happy birthday!',
      },
    ]);
    expect(await page.evaluate(() => (window as unknown as { __snapClientKey: string }).__snapClientKey)).toBe(
      'client-key-1',
    );

    const details = page.locator('main dl');
    await expect(details).toContainText('Whisper × 2');
    await expect(details).toContainText('ITS Surabaya');
    await expect(details).toContainText('Rp300.000');
    await expect(details).toContainText('QRIS');
    await expect(page).toHaveTitle('Payment received | PerennialHaven');
  });

  test('closing the payment window keeps the order, and paying again reuses it', async ({ page }) => {
    const requests = await fakeCreatePayment(page);
    await fakeSnap(page, ['close', 'success']);
    await fakePaymentStatus(page, [paid]);
    await open(page, '/checkout/bloom');
    await fillCheckout(page);
    await payButton(page).click();

    await expect(page.getByRole('status').filter({ hasText: 'The payment window was closed' })).toBeVisible();
    await expect(page.getByLabel('Name', { exact: true })).toBeEnabled();
    await expect(payButton(page)).toBeEnabled();

    await payButton(page).click();
    await expect(page).toHaveURL(statusUrl);
    expect(requests).toHaveLength(1);
    // The app navigates in-page, so the stub's records survive: snap.js loaded once, same token twice.
    const snap = await page.evaluate(() => {
      const w = window as unknown as { __snapTokens: string[]; __snapLoads: number };
      return { tokens: w.__snapTokens, loads: w.__snapLoads };
    });
    expect(snap).toEqual({ tokens: ['token-1', 'token-1'], loads: 1 });
  });

  test('changing the details after closing starts a fresh order', async ({ page }) => {
    const requests = await fakeCreatePayment(page);
    await fakeSnap(page, ['close']);
    await open(page, '/checkout/bloom');
    await fillCheckout(page);
    await payButton(page).click();
    await expect(page.getByRole('status').filter({ hasText: 'The payment window was closed' })).toBeVisible();
    await page.getByLabel('Quantity').selectOption('2');
    await payButton(page).click();
    await expect(page.getByRole('status').filter({ hasText: 'The payment window was closed' })).toBeVisible();
    expect(requests.map((request) => request.quantity)).toEqual([1, 2]);
  });

  test('a double click starts only one payment', async ({ page }) => {
    const requests = await fakeCreatePayment(page);
    await fakeSnap(page, ['close']);
    await open(page, '/checkout/whisper');
    await fillCheckout(page);
    await payButton(page).dblclick();
    await expect(page.getByRole('status').filter({ hasText: 'The payment window was closed' })).toBeVisible();
    expect(requests).toHaveLength(1);
    expect(await page.evaluate(() => (window as unknown as { __snapTokens: string[] }).__snapTokens)).toHaveLength(1);
  });

  test.describe('when the server refuses', () => {
    test.use({ ignoreConsole: /status of (503|400)/ });

    test('shows its message and lets the buyer try again', async ({ page }) => {
      await fakeCreatePayment(page, {
        status: 503,
        body: { error: 'Online payment isn’t available right now. Please order through our contact link.' },
      });
      await open(page, '/checkout/petite');
      await fillCheckout(page);
      await payButton(page).click();
      await expect(page.getByRole('alert')).toHaveText(
        'Online payment isn’t available right now. Please order through our contact link.',
      );
      await expect(payButton(page)).toBeEnabled();
    });

    test('shows field problems the server found', async ({ page }) => {
      await fakeCreatePayment(page, {
        status: 400,
        body: { error: 'Some order details need attention.', fields: { email: 'Enter an email address, such as name@example.com.' } },
      });
      await open(page, '/checkout/petite');
      await fillCheckout(page);
      await payButton(page).click();
      await expect(page.getByRole('alert')).toHaveText('Some order details need attention.');
      await expect(page.getByLabel('Email', { exact: true })).toBeFocused();
      await expect(page.getByLabel('Email', { exact: true })).toHaveAttribute('aria-invalid', 'true');
    });
  });

  test.describe('when snap.js is blocked', () => {
    test.use({ ignoreConsole: /ERR_FAILED/ });

    test('explains that the payment window could not load', async ({ page }) => {
      await fakeCreatePayment(page);
      await page.route(SNAP_SANDBOX_JS, (route) => route.abort());
      await open(page, '/checkout/petite');
      await fillCheckout(page);
      await payButton(page).click();
      await expect(page.getByRole('alert')).toContainText('The payment window couldn’t load.');
      await expect(payButton(page)).toBeEnabled();
    });
  });
});

test.describe('order status page', () => {
  test('waits on a pending payment and updates when it is paid', async ({ page }) => {
    await fakePaymentStatus(page, [pending, paid]);
    await open(page, statusUrl);
    await expect(page.locator('h1')).toHaveText('Waiting for your payment');
    await expect(page.getByRole('button', { name: 'Check again' })).toBeVisible();
    await expect(page.locator('h1')).toHaveText('Payment received', { timeout: 12_000 });
  });

  test('a failed payment offers to order again', async ({ page }) => {
    await fakeSnap(page, ['error']);
    await fakeCreatePayment(page);
    await fakePaymentStatus(page, [{ body: { orderId: ORDER_ID, state: 'failed', amount: 15000, paymentType: 'credit_card' } }]);
    await open(page, '/checkout/single');
    await fillCheckout(page);
    await payButton(page).click();
    await expect(page.locator('h1')).toHaveText('Payment not completed');
    await page.getByRole('link', { name: 'Order again' }).click();
    await expect(page).toHaveURL('/checkout/single');
  });

  test('a refunded payment says so', async ({ page }) => {
    await fakePaymentStatus(page, [{ body: { orderId: ORDER_ID, state: 'refunded', amount: 15000 } }]);
    await open(page, statusUrl);
    await expect(page.locator('h1')).toHaveText('Payment refunded');
  });

  test.describe('with failed requests', () => {
    test.use({ ignoreConsole: /status of (404|502)/ });

    test('an unknown order says it was not found', async ({ page }) => {
      await fakePaymentStatus(page, [{ status: 404, body: { orderId: 'PH-NOPE-1', state: 'not_found' } }]);
      await open(page, '/order/status?order_id=PH-NOPE-1');
      await expect(page.locator('h1')).toHaveText('Order not found');
    });

    test('a status check that fails can be retried', async ({ page }) => {
      await fakePaymentStatus(page, [{ status: 502, body: { error: 'The payment service didn’t respond.' } }, paid]);
      await open(page, statusUrl);
      await expect(page.locator('h1')).toHaveText('Couldn’t check your payment');
      await page.getByRole('button', { name: 'Check again' }).click();
      await expect(page.locator('h1')).toHaveText('Payment received');
    });
  });

  test('coming back from Midtrans skips the intro screen', async ({ page }) => {
    await fakePaymentStatus(page, [paid]);
    await page.goto(`${statusUrl}&status_code=200&transaction_status=settlement`);
    await expect(page.locator('h1')).toHaveText('Payment received');
    await expect(page.locator('.animate-intro-exit')).toHaveCount(0);
  });
});
