// POST /.netlify/functions/create-payment
// Checks the order, prices it from the catalogue (never from the browser) and opens a Midtrans Snap transaction.
import {
  ORDER_STATUS_PATH,
  getPayableProduct,
  todayInStudio,
  validateOrder,
  type CreatePaymentResponse,
  type PaymentErrorResponse,
} from '../../src/lib/checkout';
import { json } from '../../server/http';
import { createOrderId, createSnapToken, midtransConfig } from '../../server/midtrans';

const fail = (error: PaymentErrorResponse, status: number, headers?: Record<string, string>) =>
  json(error, status, headers);

export default async function createPayment(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return fail({ error: 'Use POST to start a payment.' }, 405, { Allow: 'POST' });
  }

  const config = midtransConfig();
  if (!config) {
    console.error('create-payment: MIDTRANS_SERVER_KEY or MIDTRANS_CLIENT_KEY is not set');
    return fail({ error: 'Online payment isn’t available right now. Please order through our contact link.' }, 503);
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return fail({ error: 'The order couldn’t be read. Please try again.' }, 400);
  }

  const result = validateOrder(input, todayInStudio());
  if (!result.ok) {
    return fail({ error: 'Some order details need attention.', fields: result.errors }, 400);
  }
  const { order } = result;

  const payable = getPayableProduct(order.slug);
  if (!payable) {
    return fail({ error: 'This arrangement can’t be paid online. Please order through our contact link.' }, 404);
  }
  const { product, unitPrice } = payable;

  const orderId = createOrderId();
  const notes = order.notes.replace(/\s+/g, ' ');
  try {
    const token = await createSnapToken(config, {
      transaction_details: { order_id: orderId, gross_amount: unitPrice * order.quantity },
      item_details: [{ id: product.id, price: unitPrice, quantity: order.quantity, name: product.name.slice(0, 50) }],
      customer_details: { first_name: order.name, email: order.email, phone: order.phone },
      callbacks: { finish: new URL(ORDER_STATUS_PATH, request.url).href },
      custom_field1: `Pick-up ${order.pickupDate} at ${order.pickupLocation}`,
      ...(notes ? { custom_field2: `Notes: ${notes}` } : {}),
    });
    const body: CreatePaymentResponse = { orderId, token, clientKey: config.clientKey, production: config.production };
    return json(body, 201);
  } catch (error) {
    console.error('create-payment: Midtrans Snap request failed', error);
    return fail({ error: 'The payment service didn’t respond. Please try again in a moment.' }, 502);
  }
}
