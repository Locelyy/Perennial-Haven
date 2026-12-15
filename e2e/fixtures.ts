import { test as base, expect, type Page } from '@playwright/test';

export { expect };

/**
 * Every browser test fails if the page logs a console error or throws, unless the message
 * matches `ignoreConsole` (for tests that provoke an expected failed request).
 */
export const test = base.extend<{ ignoreConsole: RegExp | null; guard: void }>({
  ignoreConsole: [null, { option: true }],
  guard: [
    async ({ page, context, ignoreConsole }, use) => {
      const problems: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error' && !ignoreConsole?.test(message.text())) {
          problems.push(`console: ${message.text()}`);
        }
      });
      page.on('pageerror', (error) => problems.push(`page error: ${error.message}`));
      // Keep runs offline-safe and fast: no web fonts, no real Linktree (in new tabs too).
      await context.route('https://fonts.googleapis.com/**', (route) =>
        route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
      );
      await context.route('https://linktr.ee/**', (route) =>
        route.fulfill({ status: 200, contentType: 'text/html', body: '<title>Linktree</title>' }),
      );
      await use();
      expect(problems, 'console errors or uncaught exceptions').toEqual([]);
    },
    { auto: true },
  ],
});

/** Open a page and wait for the green intro screen (about 2 s) to leave. */
export async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator('.animate-intro-exit')).toHaveCount(0, { timeout: 15_000 });
}

/** YYYY-MM-DD of the next given weekday (0 = Sunday) at least `minDaysAhead` days from today in Surabaya. */
export function futureDate(weekday: number, minDaysAhead = 7): string {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
  const date = new Date(`${today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + minDaysAhead);
  while (date.getUTCDay() !== weekday) {
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return date.toISOString().slice(0, 10);
}

export const SNAP_SANDBOX_JS = 'https://app.sandbox.midtrans.com/snap/snap.js';

type SnapStep = 'close' | 'success' | 'pending' | 'error';

/**
 * Stand-in for Midtrans snap.js. Each snap.pay() call follows the next step of `plan`
 * (the last step repeats) and records the token in window.__snapTokens.
 */
export async function fakeSnap(page: Page, plan: SnapStep[]) {
  await page.route(SNAP_SANDBOX_JS, (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `
        window.__snapLoads = (window.__snapLoads || 0) + 1;
        window.__snapClientKey = document.currentScript && document.currentScript.dataset.clientKey;
        window.__snapTokens = [];
        const plan = ${JSON.stringify(plan)};
        window.snap = {
          pay(token, callbacks) {
            const step = plan[Math.min(window.__snapTokens.length, plan.length - 1)];
            window.__snapTokens.push(token);
            const run = { close: () => callbacks.onClose(), success: () => callbacks.onSuccess({}),
              pending: () => callbacks.onPending({}), error: () => callbacks.onError({}) }[step];
            setTimeout(run, 50);
          },
        };`,
    }),
  );
}

export const ORDER_ID = 'PH-TEST123-ABC';

/** Fake create-payment function; returns the request bodies it received. */
export async function fakeCreatePayment(
  page: Page,
  reply: { status: number; body: unknown } = {
    status: 201,
    body: { orderId: ORDER_ID, token: 'token-1', clientKey: 'client-key-1', production: false },
  },
) {
  const requests: Record<string, unknown>[] = [];
  await page.route('**/.netlify/functions/create-payment', async (route) => {
    requests.push(route.request().postDataJSON());
    await route.fulfill({ status: reply.status, contentType: 'application/json', body: JSON.stringify(reply.body) });
  });
  return requests;
}

/** Fake payment-status function; the n-th check gets replies[n] (the last one repeats). */
export async function fakePaymentStatus(page: Page, replies: { status?: number; body: unknown }[]) {
  let calls = 0;
  await page.route('**/.netlify/functions/payment-status?*', async (route) => {
    const reply = replies[Math.min(calls, replies.length - 1)];
    calls += 1;
    await route.fulfill({ status: reply.status ?? 200, contentType: 'application/json', body: JSON.stringify(reply.body) });
  });
  return { calls: () => calls };
}

/** Fill the checkout form with valid details (pick-up at Waru, a week ahead). */
export async function fillCheckout(page: Page, overrides: { pickup?: string; date?: string } = {}) {
  await page.getByLabel('Name', { exact: true }).fill('Test Buyer');
  await page.getByLabel('WhatsApp number', { exact: true }).fill('0812 3456 7890');
  await page.getByLabel('Email', { exact: true }).fill('buyer@example.com');
  await page.getByRole('radio', { name: new RegExp(`^${overrides.pickup ?? 'Waru'}`) }).check();
  await page.getByLabel('Pick-up date', { exact: true }).fill(overrides.date ?? futureDate(1));
}
