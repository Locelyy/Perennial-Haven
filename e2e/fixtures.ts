import { test as base, expect, type Page, type Route } from '@playwright/test';
import type { ContactMessage } from '../src/lib/contact';
import { FEEDBACK_API, type AdminInbox } from '../src/lib/feedback';
import { REVIEW_PAGE_SIZE, summarizeReviews, type Review, type ReviewsPage } from '../src/lib/reviews';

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
      // `vite preview` doesn't run the functions: pages see no reviews unless a test fakes some.
      await context.route(isPath(FEEDBACK_API.reviews), (route) => route.fulfill({ json: reviewsPage([]) }));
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

/** Matches requests to one path on the site, whatever the query string. */
export const isPath = (pathname: string) => (url: URL) => url.pathname === pathname;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Five reviews, newest first: average 3.8. */
export const SAMPLE_REVIEWS: Review[] = [
  { id: 'R-T5-A', rating: 5, name: 'Ayu Lestari', message: 'Beautiful Whisper bouquet, exactly like the picture.', createdAt: '2026-12-20T03:00:00.000Z' },
  { id: 'R-T4-A', rating: 5, name: 'Sekar', message: 'Petite was perfect for a graduation gift.', createdAt: '2026-12-18T03:00:00.000Z' },
  { id: 'R-T3-A', rating: 2, name: 'Rina', message: 'Nice flowers, but I waited a while at pick-up.', createdAt: '2026-12-15T03:00:00.000Z' },
  { id: 'R-T2-A', rating: 4, name: 'Dimas', message: 'Bloom for my mum.\n\nColours were brighter than the photo.', createdAt: '2026-12-10T03:00:00.000Z' },
  { id: 'R-T1-A', rating: 3, name: 'Wulan', message: 'Good, a little small for the price.', createdAt: '2026-12-01T03:00:00.000Z' },
];

/** `count` made-up reviews, newest first. */
export function manyReviews(count: number): Review[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `R-MANY${index}-A`,
    rating: (index % 5) + 1,
    name: `Guest ${index + 1}`,
    message: `Review number ${index + 1}.`,
    createdAt: new Date(Date.UTC(2026, 11, 20) - index * DAY_MS).toISOString(),
  }));
}

/** The reviews function's answer for `all` at `offset`. */
export function reviewsPage(all: Review[], offset = 0): ReviewsPage {
  const end = offset + REVIEW_PAGE_SIZE;
  return { reviews: all.slice(offset, end), summary: summarizeReviews(all), nextOffset: end < all.length ? end : null };
}

/** Fake reviews function serving `list` a page at a time; push to `list` to change what it serves. */
export async function fakeReviews(page: Page, list: Review[]) {
  const offsets: number[] = [];
  await page.route(isPath(FEEDBACK_API.reviews), async (route) => {
    const offset = Number(new URL(route.request().url()).searchParams.get('offset') ?? 0);
    offsets.push(offset);
    await route.fulfill({ json: reviewsPage(list, offset) });
  });
  return { list, offsets };
}

type Reply = { status: number; body: unknown; contentType?: string };

async function fulfillReply(route: Route, reply: Reply) {
  await route.fulfill({
    status: reply.status,
    contentType: reply.contentType ?? 'application/json',
    body: typeof reply.body === 'string' ? reply.body : JSON.stringify(reply.body),
  });
}

/**
 * Fake review submission; returns the request bodies it received. Without `reply` it publishes the
 * review: answers 201 and adds it to `list` (the fake reviews function's list), when given.
 */
export async function fakeSubmitReview(page: Page, options: { reply?: Reply; list?: Review[] } = {}) {
  const requests: Record<string, unknown>[] = [];
  await page.route(isPath(FEEDBACK_API.submitReview), async (route) => {
    const body = route.request().postDataJSON() as Record<string, unknown>;
    requests.push(body);
    if (options.reply) {
      await fulfillReply(route, options.reply);
      return;
    }
    const review: Review = {
      id: `R-NEW${requests.length}-A`,
      rating: Number(body.rating),
      name: String(body.name).trim(),
      message: String(body.message).trim(),
      createdAt: new Date().toISOString(),
    };
    options.list?.unshift(review);
    await route.fulfill({ status: 201, json: { review } });
  });
  return requests;
}

/** Fake contact function; returns the request bodies it received. */
export async function fakeContact(page: Page, reply: Reply = { status: 201, body: { id: 'M-TEST-A' } }) {
  const requests: Record<string, unknown>[] = [];
  await page.route(isPath(FEEDBACK_API.contact), async (route) => {
    requests.push(route.request().postDataJSON() as Record<string, unknown>);
    await fulfillReply(route, reply);
  });
  return requests;
}

export const ADMIN_PASSWORD = 'studio password 2026';

export const SAMPLE_MESSAGES: ContactMessage[] = [
  {
    id: 'M-T2-A',
    name: 'Maya',
    replyTo: 'maya@example.com',
    replyVia: 'email',
    topic: 'custom',
    message: 'Do you make bridal bouquets with white tulips?',
    createdAt: '2026-12-21T03:00:00.000Z',
  },
  {
    id: 'M-T1-A',
    name: 'Budi',
    replyTo: '081234567890',
    replyVia: 'whatsapp',
    topic: 'order',
    orderId: 'PH-TEST123-ABC',
    message: 'Can I pick up on Friday instead?',
    createdAt: '2026-12-19T03:00:00.000Z',
  },
];

/**
 * Fake studio admin function holding `inbox`: right password → GET lists it and DELETE removes from it;
 * anything else → 401. `reply` overrides every answer. Returns the requests it received.
 */
export async function fakeAdmin(
  page: Page,
  options: { inbox?: AdminInbox; password?: string; reply?: Reply } = {},
) {
  const inbox: AdminInbox = options.inbox ?? { reviews: [...SAMPLE_REVIEWS], messages: [...SAMPLE_MESSAGES] };
  const state = { inbox, password: options.password ?? ADMIN_PASSWORD, reply: options.reply };
  const requests: { method: string; url: URL; authorization: string | null }[] = [];
  await page.route(isPath(FEEDBACK_API.admin), async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const authorization = await request.headerValue('authorization');
    requests.push({ method: request.method(), url, authorization });
    if (state.reply) {
      await fulfillReply(route, state.reply);
      return;
    }
    if (authorization !== `Bearer ${encodeURIComponent(state.password)}`) {
      await route.fulfill({ status: 401, json: { error: 'That password isn’t right.' } });
      return;
    }
    if (request.method() === 'DELETE') {
      const id = url.searchParams.get('id');
      const key = url.searchParams.get('type') === 'review' ? 'reviews' : 'messages';
      const list = state.inbox[key] as { id: string }[];
      const found = list.some((item) => item.id === id);
      state.inbox = { ...state.inbox, [key]: list.filter((item) => item.id !== id) };
      await route.fulfill(found ? { json: { deleted: id } } : { status: 404, json: { error: 'Already deleted.' } });
      return;
    }
    await route.fulfill({ json: state.inbox });
  });
  return { requests, state };
}

/** Open the admin page and sign in with the fake admin's password. */
export async function signInToStudio(page: Page, password = ADMIN_PASSWORD) {
  await open(page, '/studio');
  await page.getByLabel('Admin password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}
