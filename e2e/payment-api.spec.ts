// The server half of checkout: the two Netlify Functions, called directly with Midtrans faked.
// Nothing here reaches Midtrans.
import { expect, test } from '@playwright/test';
import createPayment from '../netlify/functions/create-payment';
import paymentStatus from '../netlify/functions/payment-status';
import { ORDER_ID_PATTERN, fixedPrice, formatRupiah, todayInStudio, validateOrder } from '../src/lib/checkout';

type Call = { url: string; init?: RequestInit };
let calls: Call[] = [];
let reply: () => Response = () => new Response('{}', { status: 500 });
const realFetch = globalThis.fetch;
const realConsoleError = console.error;
const env = process.env;

function nextWeekday(day: number): string {
  const date = new Date(`${todayInStudio()}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 7);
  while (date.getUTCDay() !== day) {
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return date.toISOString().slice(0, 10);
}
const monday = nextWeekday(1);
const saturday = nextWeekday(6);
const order = {
  slug: 'whisper',
  quantity: 2,
  name: '  Test  Buyer ',
  phone: '0812-3456 7890',
  email: 'buyer@example.com',
  pickupLocation: 'Waru',
  pickupDate: monday,
  notes: 'Pink shade\nplease',
};

const post = (body: unknown) =>
  new Request('https://shop.test/.netlify/functions/create-payment', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
const status = (orderId: string) =>
  new Request(`https://shop.test/.netlify/functions/payment-status?order_id=${encodeURIComponent(orderId)}`);
const sentBody = () => JSON.parse(String(calls[0]?.init?.body));
const midtrans = (body: object, code = 200) => {
  reply = () => new Response(JSON.stringify(body), { status: code });
};

test.beforeEach(() => {
  calls = [];
  reply = () => new Response(JSON.stringify({ token: 'snap-token', redirect_url: 'https://x' }), { status: 201 });
  globalThis.fetch = (async (url: string | URL, init?: RequestInit) => {
    calls.push({ url: String(url), init });
    return reply();
  }) as typeof fetch;
  env.MIDTRANS_SERVER_KEY = 'SB-Mid-server-test';
  env.MIDTRANS_CLIENT_KEY = 'SB-Mid-client-test';
  env.MIDTRANS_PRODUCTION = 'false';
  // The functions log Midtrans failures on purpose; keep the test output readable.
  console.error = () => {};
});

test.afterEach(() => {
  globalThis.fetch = realFetch;
  console.error = realConsoleError;
  delete env.MIDTRANS_SERVER_KEY;
  delete env.MIDTRANS_CLIENT_KEY;
  delete env.MIDTRANS_PRODUCTION;
});

test.describe('shared checkout rules', () => {
  test('reads only fixed prices', () => {
    expect(fixedPrice('Rp150.000')).toBe(150000);
    expect(fixedPrice('Rp15.000')).toBe(15000);
    expect(fixedPrice('Rp1.250.000')).toBe(1250000);
    expect(fixedPrice('Mulai dari Rp400.000')).toBeNull();
    expect(fixedPrice('Price on request')).toBeNull();
    expect(formatRupiah(300000)).toBe('Rp300.000');
  });

  test('accepts a good order and tidies it', () => {
    const result = validateOrder(order, todayInStudio());
    expect(result.ok && result.order).toMatchObject({ name: 'Test Buyer', phone: '081234567890', quantity: 2 });
  });

  test('refuses bad orders field by field', () => {
    const today = todayInStudio();
    const empty = validateOrder({}, today);
    expect(empty.ok ? [] : Object.keys(empty.errors).sort()).toEqual(
      ['email', 'name', 'phone', 'pickupDate', 'pickupLocation', 'quantity'].sort(),
    );
    const cases: [Partial<typeof order> & Record<string, unknown>, string][] = [
      [{ pickupDate: '2020-01-06' }, 'pickupDate'],
      [{ pickupDate: '2027-02-30' }, 'pickupDate'],
      [{ pickupLocation: 'ITS Surabaya', pickupDate: saturday }, 'pickupDate'],
      [{ pickupLocation: 'Jakarta' }, 'pickupLocation'],
      [{ quantity: 0 }, 'quantity'],
      [{ quantity: 11 }, 'quantity'],
      [{ quantity: 1.5 }, 'quantity'],
      [{ phone: '0812' }, 'phone'],
      [{ email: 'nope' }, 'email'],
      [{ notes: 'x'.repeat(241) }, 'notes'],
    ];
    for (const [change, field] of cases) {
      const result = validateOrder({ ...order, ...change }, today);
      expect(result.ok ? null : Object.keys(result.errors), JSON.stringify(change)).toEqual([field]);
    }
    expect(validateOrder({ ...order, pickupLocation: 'ITS Surabaya', pickupDate: monday }, today).ok).toBe(true);
    expect(validateOrder({ ...order, quantity: '3' }, today).ok).toBe(true);
    expect(validateOrder({ ...order, phone: '+62 812 3456 7890' }, today).ok).toBe(true);
  });
});

test.describe('create-payment', () => {
  test('prices the order from the catalogue and opens a Snap transaction', async () => {
    const response = await createPayment(post({ ...order, price: 1, gross_amount: 1 }));
    expect(response.status).toBe(201);
    expect(response.headers.get('cache-control')).toBe('no-store');
    const body = await response.json();
    expect(body).toMatchObject({ token: 'snap-token', clientKey: 'SB-Mid-client-test', production: false });
    expect(body.orderId).toMatch(ORDER_ID_PATTERN);
    expect(JSON.stringify(body)).not.toContain('server');

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('https://app.sandbox.midtrans.com/snap/v1/transactions');
    expect(new Headers(calls[0].init?.headers).get('authorization')).toBe(
      `Basic ${btoa('SB-Mid-server-test:')}`,
    );
    expect(sentBody()).toEqual({
      transaction_details: { order_id: body.orderId, gross_amount: 300000 },
      item_details: [{ id: 'bouquet-whisper', price: 150000, quantity: 2, name: 'Whisper' }],
      customer_details: { first_name: 'Test Buyer', email: 'buyer@example.com', phone: '081234567890' },
      callbacks: { finish: 'https://shop.test/order/status' },
      custom_field1: `Pick-up ${monday} at Waru`,
      custom_field2: 'Notes: Pink shade please',
    });
  });

  test('leaves out empty notes and keeps full-length notes whole', async () => {
    await createPayment(post({ ...order, notes: '' }));
    expect(sentBody()).not.toHaveProperty('custom_field2');
    calls = [];
    await createPayment(post({ ...order, notes: 'y'.repeat(240) }));
    expect(sentBody().custom_field2).toBe(`Notes: ${'y'.repeat(240)}`);
    expect(sentBody().custom_field2.length).toBeLessThanOrEqual(255);
  });

  test('uses the production endpoint with production keys', async () => {
    env.MIDTRANS_PRODUCTION = 'true';
    const response = await createPayment(post(order));
    expect((await response.json()).production).toBe(true);
    expect(calls[0].url).toBe('https://app.midtrans.com/snap/v1/transactions');
  });

  test('refuses what it should, without calling Midtrans', async () => {
    const cases: [Request, number][] = [
      [new Request('https://shop.test/x'), 405],
      [post('{not json'), 400],
      [post({ ...order, email: 'nope' }), 400],
      [post({ ...order, slug: 'custom-size' }), 404],
      [post({ ...order, slug: 'korean-style' }), 404],
      [post({ ...order, slug: 'unknown' }), 404],
    ];
    for (const [request, code] of cases) {
      expect((await createPayment(request)).status).toBe(code);
    }
    expect(calls).toHaveLength(0);
    const invalid = await (await createPayment(post({ ...order, email: 'nope' }))).json();
    expect(invalid.fields).toEqual({ email: 'Enter an email address, such as name@example.com.' });
  });

  test('says payments are off when the keys are missing', async () => {
    delete env.MIDTRANS_SERVER_KEY;
    expect((await createPayment(post(order))).status).toBe(503);
    expect(calls).toHaveLength(0);
  });

  test('turns Midtrans failures into a 502', async () => {
    midtrans({ error_messages: ['Access denied'] }, 401);
    expect((await createPayment(post(order))).status).toBe(502);
    reply = () => {
      throw new DOMException('timed out', 'TimeoutError');
    };
    expect((await createPayment(post(order))).status).toBe(502);
  });
});

test.describe('payment-status', () => {
  const id = 'PH-MJ5Z3K1A-1X9QF2';

  test('maps each Midtrans status to what the buyer sees', async () => {
    const cases: [object, string][] = [
      [{ transaction_status: 'settlement' }, 'paid'],
      [{ transaction_status: 'capture', fraud_status: 'accept' }, 'paid'],
      [{ transaction_status: 'capture', fraud_status: 'challenge' }, 'pending'],
      [{ transaction_status: 'capture', fraud_status: 'deny' }, 'failed'],
      [{ transaction_status: 'pending' }, 'pending'],
      [{ transaction_status: 'expire' }, 'failed'],
      [{ transaction_status: 'cancel' }, 'failed'],
      [{ transaction_status: 'deny' }, 'failed'],
      [{ transaction_status: 'refund' }, 'refunded'],
      [{ transaction_status: 'something_new' }, 'pending'],
    ];
    for (const [midtransStatus, state] of cases) {
      midtrans({ status_code: '200', gross_amount: '300000.00', payment_type: 'qris', ...midtransStatus });
      const body = await (await paymentStatus(status(id))).json();
      expect(body, JSON.stringify(midtransStatus)).toEqual({ orderId: id, state, amount: 300000, paymentType: 'qris' });
    }
    expect(calls[0].url).toBe(`https://api.sandbox.midtrans.com/v2/${id}/status`);
  });

  test('reports unknown orders as not found', async () => {
    midtrans({ status_code: '404', status_message: "Transaction doesn't exist." }, 404);
    let response = await paymentStatus(status(id));
    expect(response.status).toBe(404);
    expect((await response.json()).state).toBe('not_found');

    midtrans({ status_code: '404', status_message: "Transaction doesn't exist." }, 200);
    response = await paymentStatus(status(id));
    expect((await response.json()).state).toBe('not_found');
  });

  test('never forwards a malformed order id to Midtrans', async () => {
    const response = await paymentStatus(status('../../v2/anything'));
    expect(response.status).toBe(404);
    expect(calls).toHaveLength(0);
  });

  test('turns Midtrans failures into a 502 and missing keys into a 503', async () => {
    midtrans({ status_code: '401', status_message: 'Unauthorized' }, 401);
    expect((await paymentStatus(status(id))).status).toBe(502);
    midtrans({ status_code: '401', status_message: 'Unauthorized' }, 200);
    expect((await paymentStatus(status(id))).status).toBe(502);
    delete env.MIDTRANS_SERVER_KEY;
    expect((await paymentStatus(status(id))).status).toBe(503);
  });
});
