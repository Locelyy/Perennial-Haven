// The server half of reviews, contact messages and the studio admin page: the four Netlify Functions,
// called directly against a real local Netlify Blobs server, the same one `npm run dev` uses.
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { getStore, setEnvironmentContext } from '@netlify/blobs';
import { BlobsServer } from '@netlify/blobs/server';
import contact, { config as contactConfig } from '../netlify/functions/contact';
import reviews, { config as reviewsConfig } from '../netlify/functions/reviews';
import studioAdmin, { config as adminConfig } from '../netlify/functions/studio-admin';
import submitReview, { config as submitConfig } from '../netlify/functions/submit-review';
import { STORE_NAME, updateList } from '../server/store';
import { replyLink, validateContact } from '../src/lib/contact';
import { FEEDBACK_API, cleanText, containsLink } from '../src/lib/feedback';
import { REVIEW_PAGE_SIZE, summarizeReviews, validateReview, type Review } from '../src/lib/reviews';

const SITE = 'https://shop.test';
const PASSWORD = 'correct horse battery staple';
const ID_PATTERN = /^[A-Z]-[A-Z0-9]+-[A-Z0-9]+$/;
const env = process.env;
const realFetch = globalThis.fetch;
const realConsoleError = console.error;

let blobs: BlobsServer;
let directory: string;
let blobsContext = '';

test.beforeAll(async () => {
  directory = await mkdtemp(path.join(tmpdir(), 'perennialhaven-blobs-'));
  blobs = new BlobsServer({ directory, token: 'test-token' });
  const { port } = await blobs.start();
  const url = `http://localhost:${port}`;
  setEnvironmentContext({ edgeURL: url, uncachedEdgeURL: url, siteID: 'test-site', token: 'test-token' });
  blobsContext = env.NETLIFY_BLOBS_CONTEXT ?? '';
});

test.afterAll(async () => {
  await blobs.stop();
  await rm(directory, { recursive: true, force: true });
  delete env.NETLIFY_BLOBS_CONTEXT;
});

test.beforeEach(async () => {
  const store = getStore({ name: STORE_NAME, consistency: 'strong' });
  await Promise.all([store.delete('reviews'), store.delete('messages')]);
  env.STUDIO_ADMIN_PASSWORD = PASSWORD;
  // The functions log storage failures on purpose; keep the test output readable.
  console.error = () => {};
});

test.afterEach(() => {
  globalThis.fetch = realFetch;
  console.error = realConsoleError;
  env.NETLIFY_BLOBS_CONTEXT = blobsContext;
  delete env.STUDIO_ADMIN_PASSWORD;
});

const post = (pathname: string, body: unknown) =>
  new Request(SITE + pathname, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
const get = (pathname: string) => new Request(SITE + pathname);
const asAdmin = (method: string, query = '', password: string | null = PASSWORD) =>
  new Request(`${SITE}${FEEDBACK_API.admin}${query}`, {
    method,
    headers: password === null ? {} : { authorization: `Bearer ${encodeURIComponent(password)}` },
  });

const listReviews = async (query = '') => (await reviews(get(FEEDBACK_API.reviews + query))).json();
const inbox = async () => (await studioAdmin(asAdmin('GET'))).json();

const review = { rating: 5, name: 'Ayu', message: 'Lovely bouquet, thank you!' };
const message = {
  name: 'Budi',
  replyTo: '0812-3456 7890',
  topic: 'order',
  orderId: 'ph-mj5z3k1a-1x9qf2',
  message: 'Can I pick up on Friday instead?',
};

function sampleReview(index: number): Review {
  return { id: `R-TEST${index}-X`, rating: (index % 5) + 1, name: `Reviewer ${index}`, message: 'Fine.', createdAt: new Date(2026, 0, index + 1).toISOString() };
}

test.describe('shared feedback rules', () => {
  test('tidy text and spot links', () => {
    expect(cleanText('  Lovely \t flowers\r\n\n\n\nThank   you  ')).toBe('Lovely flowers\n\nThank you');
    expect(cleanText(42)).toBe('');
    expect(containsLink('see https://spam.example')).toBe(true);
    expect(containsLink('visit www.spam.example')).toBe(true);
    expect(containsLink('Whisper was Rp150.000, e.g. great value.')).toBe(false);
  });

  test('check reviews field by field', () => {
    const empty = validateReview({});
    expect(empty.ok ? [] : Object.keys(empty.errors).sort()).toEqual(['message', 'name', 'rating']);
    const cases: [Record<string, unknown>, string][] = [
      [{ rating: 0 }, 'rating'],
      [{ rating: 6 }, 'rating'],
      [{ rating: 4.5 }, 'rating'],
      [{ name: '   ' }, 'name'],
      [{ name: 'x'.repeat(61) }, 'name'],
      [{ name: 'www.spam.example' }, 'name'],
      [{ message: 'x'.repeat(601) }, 'message'],
      [{ message: 'Cheap deals at https://spam.example' }, 'message'],
    ];
    for (const [change, field] of cases) {
      const result = validateReview({ ...review, ...change });
      expect(result.ok ? null : Object.keys(result.errors), JSON.stringify(change)).toEqual([field]);
    }
    expect(validateReview({ ...review, rating: '4' })).toEqual({ ok: true, review: { ...review, rating: 4 } });
  });

  test('summarize ratings', () => {
    expect(summarizeReviews([{ rating: 5 }, { rating: 4 }, { rating: 4 }])).toEqual({
      count: 3,
      average: 4.3,
      breakdown: [
        { rating: 5, count: 1 },
        { rating: 4, count: 2 },
        { rating: 3, count: 0 },
        { rating: 2, count: 0 },
        { rating: 1, count: 0 },
      ],
    });
    expect(summarizeReviews([]).average).toBeNull();
  });

  test('check contact messages and tidy reply details', () => {
    const result = validateContact(message);
    expect(result).toEqual({
      ok: true,
      message: {
        name: 'Budi',
        replyTo: '081234567890',
        replyVia: 'whatsapp',
        topic: 'order',
        orderId: 'PH-MJ5Z3K1A-1X9QF2',
        message: 'Can I pick up on Friday instead?',
      },
    });
    expect(validateContact({ ...message, replyTo: 'budi@example.com', orderId: '' })).toMatchObject({
      ok: true,
      message: { replyTo: 'budi@example.com', replyVia: 'email' },
    });
    const empty = validateContact({});
    expect(empty.ok ? [] : Object.keys(empty.errors).sort()).toEqual(['message', 'name', 'replyTo', 'topic']);
    const cases: [Record<string, unknown>, string][] = [
      [{ replyTo: '0812' }, 'replyTo'],
      [{ replyTo: 'budi@' }, 'replyTo'],
      [{ topic: 'refund' }, 'topic'],
      [{ orderId: 'ORDER-1' }, 'orderId'],
      [{ message: 'x'.repeat(1001) }, 'message'],
    ];
    for (const [change, field] of cases) {
      const checked = validateContact({ ...message, ...change });
      expect(checked.ok ? null : Object.keys(checked.errors), JSON.stringify(change)).toEqual([field]);
    }
  });

  test('build reply links', () => {
    expect(replyLink({ replyTo: '081234567890', replyVia: 'whatsapp' })).toBe('https://wa.me/6281234567890');
    expect(replyLink({ replyTo: '+6281234567890', replyVia: 'whatsapp' })).toBe('https://wa.me/6281234567890');
    expect(replyLink({ replyTo: 'budi@example.com', replyVia: 'email' })).toBe(
      'mailto:budi@example.com?subject=Your%20message%20to%20PerennialHaven',
    );
    // An address can't smuggle extra recipients into the reply.
    expect(replyLink({ replyTo: 'x?cc=evil@example.com', replyVia: 'email' })).toBe(
      'mailto:x%3Fcc%3Devil@example.com?subject=Your%20message%20to%20PerennialHaven',
    );
  });
});

test('each function is served at the path the site calls, and only the write endpoints are rate limited', () => {
  expect(reviewsConfig.path).toBe(FEEDBACK_API.reviews);
  expect(submitConfig.path).toBe(FEEDBACK_API.submitReview);
  expect(contactConfig.path).toBe(FEEDBACK_API.contact);
  expect(adminConfig.path).toBe(FEEDBACK_API.admin);
  for (const config of [submitConfig, contactConfig]) {
    expect(config.rateLimit).toEqual({ windowLimit: 5, windowSize: 180, aggregateBy: ['ip', 'domain'] });
  }
  expect(reviewsConfig).not.toHaveProperty('rateLimit');
});

test.describe('reviews', () => {
  test('publishes a review at once and lists reviews newest first with a summary', async () => {
    const response = await submitReview(post(FEEDBACK_API.submitReview, { ...review, name: '  Ayu  ', message: 'Lovely\n\n\n\nbouquet' }));
    expect(response.status).toBe(201);
    expect(response.headers.get('cache-control')).toBe('no-store');
    const { review: saved } = await response.json();
    expect(saved).toMatchObject({ rating: 5, name: 'Ayu', message: 'Lovely\n\nbouquet' });
    expect(saved.id).toMatch(ID_PATTERN);
    expect(Number.isNaN(Date.parse(saved.createdAt))).toBe(false);

    await submitReview(post(FEEDBACK_API.submitReview, { ...review, name: 'Rina', rating: 2 }));
    await submitReview(post(FEEDBACK_API.submitReview, { ...review, name: 'Dimas', rating: 4 }));
    const page = await listReviews();
    expect(page.reviews.map((item: Review) => item.name)).toEqual(['Dimas', 'Rina', 'Ayu']);
    expect(page.summary).toMatchObject({ count: 3, average: 3.7 });
    expect(page.nextOffset).toBeNull();
  });

  test('pages through reviews', async () => {
    const all = Array.from({ length: REVIEW_PAGE_SIZE + 2 }, (_, index) => sampleReview(index));
    await updateList<Review>('reviews', () => all);

    const first = await listReviews();
    expect(first.reviews).toEqual(all.slice(0, REVIEW_PAGE_SIZE));
    expect(first.nextOffset).toBe(REVIEW_PAGE_SIZE);
    expect(first.summary.count).toBe(all.length);

    const second = await listReviews(`?offset=${REVIEW_PAGE_SIZE}`);
    expect(second.reviews).toEqual(all.slice(REVIEW_PAGE_SIZE));
    expect(second.nextOffset).toBeNull();

    expect((await listReviews('?offset=nonsense')).reviews).toEqual(first.reviews);
  });

  test('refuses what it should without saving anything', async () => {
    const cases: [Response, number][] = [
      [await submitReview(get(FEEDBACK_API.submitReview)), 405],
      [await submitReview(post(FEEDBACK_API.submitReview, '{not json')), 400],
      [await submitReview(post(FEEDBACK_API.submitReview, { ...review, rating: 9 })), 400],
      [await submitReview(post(FEEDBACK_API.submitReview, { ...review, message: 'Visit www.spam.example' })), 400],
      [await reviews(post(FEEDBACK_API.reviews, review)), 405],
    ];
    expect(cases.map(([response]) => response.status)).toEqual(cases.map(([, status]) => status));
    const invalid = await (await submitReview(post(FEEDBACK_API.submitReview, { rating: 9 }))).json();
    expect(invalid).toEqual({
      error: 'Some details need attention.',
      fields: {
        rating: 'Choose a rating from 1 to 5 stars.',
        name: 'Enter your name.',
        message: 'Tell us how your flowers were.',
      },
    });
    expect((await listReviews()).summary.count).toBe(0);
  });

  test('answers a bot that fills in the hidden field as if it worked, and keeps nothing', async () => {
    const response = await submitReview(post(FEEDBACK_API.submitReview, { ...review, website: 'https://spam.example' }));
    expect(response.status).toBe(201);
    expect((await listReviews()).summary.count).toBe(0);
  });

  test('keeps every review when many arrive at once', async () => {
    const responses = await Promise.all(
      Array.from({ length: 12 }, (_, index) => submitReview(post(FEEDBACK_API.submitReview, { ...review, name: `Guest ${index}` }))),
    );
    expect(responses.map((response) => response.status)).toEqual(Array(12).fill(201));
    expect((await listReviews()).summary.count).toBe(12);
  });

  test('retries a write that lost a race with another function instance', async () => {
    // Another instance of the function, with its own connection to the store.
    const other = getStore({ name: STORE_NAME, consistency: 'strong', fetch: realFetch });
    await other.setJSON('reviews', [{ ...sampleReview(1), name: 'First' }]);
    let raced = false;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      if (!raced && init?.method?.toUpperCase() === 'PUT') {
        raced = true;
        // It saves a review after this instance read the list and before it writes.
        const current = (await other.get('reviews', { type: 'json' })) as Review[];
        await other.setJSON('reviews', [{ ...sampleReview(2), name: 'Rival' }, ...current]);
      }
      return realFetch(input, init);
    }) as typeof fetch;

    const response = await submitReview(post(FEEDBACK_API.submitReview, { ...review, name: 'Newest' }));
    globalThis.fetch = realFetch;
    expect(response.status).toBe(201);
    expect(raced).toBe(true);
    expect((await listReviews()).reviews.map((item: Review) => item.name)).toEqual(['Newest', 'Rival', 'First']);
  });
});

test.describe('contact', () => {
  test('keeps a message for the studio, tidied', async () => {
    const response = await contact(post(FEEDBACK_API.contact, message));
    expect(response.status).toBe(201);
    const { id } = await response.json();
    expect(id).toMatch(ID_PATTERN);
    const { messages } = await inbox();
    expect(messages).toEqual([
      {
        id,
        name: 'Budi',
        replyTo: '081234567890',
        replyVia: 'whatsapp',
        topic: 'order',
        orderId: 'PH-MJ5Z3K1A-1X9QF2',
        message: 'Can I pick up on Friday instead?',
        createdAt: expect.any(String),
      },
    ]);
  });

  test('refuses what it should, and drops messages from bots', async () => {
    expect((await contact(get(FEEDBACK_API.contact))).status).toBe(405);
    expect((await contact(post(FEEDBACK_API.contact, '{'))).status).toBe(400);
    const invalid = await contact(post(FEEDBACK_API.contact, { ...message, replyTo: 'nope' }));
    expect(invalid.status).toBe(400);
    expect((await invalid.json()).fields).toEqual({ replyTo: 'Enter an email address or WhatsApp number we can reply to.' });
    expect((await contact(post(FEEDBACK_API.contact, { ...message, website: 'x' }))).status).toBe(201);
    expect((await inbox()).messages).toEqual([]);
  });
});

test.describe('studio admin', () => {
  test('stays off until a password of at least 12 characters is set', async () => {
    delete env.STUDIO_ADMIN_PASSWORD;
    expect((await studioAdmin(asAdmin('GET'))).status).toBe(503);
    env.STUDIO_ADMIN_PASSWORD = 'short-pass1';
    expect((await studioAdmin(asAdmin('GET', '', 'short-pass1'))).status).toBe(503);
  });

  test('refuses a missing, wrong or garbled password', async () => {
    for (const request of [asAdmin('GET', '', null), asAdmin('GET', '', 'wrong password!!'), asAdmin('DELETE', '?type=review&id=R-A-B', 'nope')]) {
      const response = await studioAdmin(request);
      expect(response.status).toBe(401);
      expect(response.headers.get('www-authenticate')).toBe('Bearer');
    }
    const garbled = new Request(SITE + FEEDBACK_API.admin, { headers: { authorization: 'Bearer %E0%A4%A' } });
    expect((await studioAdmin(garbled)).status).toBe(401);
    expect((await studioAdmin(asAdmin('POST'))).status).toBe(405);
  });

  test('accepts a password with any characters', async () => {
    env.STUDIO_ADMIN_PASSWORD = 'mawar-melati-🌹-semuanya-indah';
    expect((await studioAdmin(asAdmin('GET', '', 'mawar-melati-🌹-semuanya-indah'))).status).toBe(200);
  });

  test('lists every review and message, newest first', async () => {
    await submitReview(post(FEEDBACK_API.submitReview, review));
    await submitReview(post(FEEDBACK_API.submitReview, { ...review, name: 'Rina', rating: 1 }));
    await contact(post(FEEDBACK_API.contact, message));
    const response = await studioAdmin(asAdmin('GET'));
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    const body = await response.json();
    expect(body.reviews.map((item: Review) => item.name)).toEqual(['Rina', 'Ayu']);
    expect(body.messages).toHaveLength(1);
  });

  test('deletes a review, which leaves the public list at once', async () => {
    await submitReview(post(FEEDBACK_API.submitReview, review));
    const { review: bad } = await (await submitReview(post(FEEDBACK_API.submitReview, { ...review, name: 'Troll', rating: 1 }))).json();

    const response = await studioAdmin(asAdmin('DELETE', `?type=review&id=${bad.id}`));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ deleted: bad.id });
    const page = await listReviews();
    expect(page.reviews.map((item: Review) => item.name)).toEqual(['Ayu']);
    expect(page.summary).toMatchObject({ count: 1, average: 5 });

    expect((await studioAdmin(asAdmin('DELETE', `?type=review&id=${bad.id}`))).status).toBe(404);
  });

  test('deletes a message, and refuses unclear deletes', async () => {
    const { id } = await (await contact(post(FEEDBACK_API.contact, message))).json();
    expect((await studioAdmin(asAdmin('DELETE', `?type=message&id=${id}`))).status).toBe(200);
    expect((await inbox()).messages).toEqual([]);

    expect((await studioAdmin(asAdmin('DELETE', `?type=everything&id=${id}`))).status).toBe(400);
    expect((await studioAdmin(asAdmin('DELETE', '?type=review&id=../../reviews'))).status).toBe(404);
  });
});

test('every function answers 503 when storage is not available', async () => {
  delete env.NETLIFY_BLOBS_CONTEXT;
  expect((await reviews(get(FEEDBACK_API.reviews))).status).toBe(503);
  expect((await submitReview(post(FEEDBACK_API.submitReview, review))).status).toBe(503);
  expect((await contact(post(FEEDBACK_API.contact, message))).status).toBe(503);
  expect((await studioAdmin(asAdmin('GET'))).status).toBe(503);
  expect((await studioAdmin(asAdmin('DELETE', '?type=review&id=R-A-B'))).status).toBe(503);
});
