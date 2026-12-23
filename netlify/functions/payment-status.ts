// GET /.netlify/functions/payment-status?order_id=PH-…
// Asks Midtrans for the order's status, so the order page never trusts the redirect's query string.
import {
  ORDER_ID_PATTERN,
  type PaymentErrorResponse,
  type PaymentStatusResponse,
} from '../../src/lib/checkout';
import { json } from '../../server/http';
import { fetchTransactionStatus, midtransConfig, paymentState } from '../../server/midtrans';

export default async function paymentStatus(request: Request): Promise<Response> {
  if (request.method !== 'GET') {
    return json({ error: 'Use GET to check a payment.' } satisfies PaymentErrorResponse, 405, { Allow: 'GET' });
  }

  const orderId = new URL(request.url).searchParams.get('order_id') ?? '';
  if (!ORDER_ID_PATTERN.test(orderId)) {
    return json({ orderId, state: 'not_found' } satisfies PaymentStatusResponse, 404);
  }

  const config = midtransConfig();
  if (!config) {
    console.error('payment-status: MIDTRANS_SERVER_KEY or MIDTRANS_CLIENT_KEY is not set');
    return json({ error: 'Payment status isn’t available right now.' } satisfies PaymentErrorResponse, 503);
  }

  try {
    const status = await fetchTransactionStatus(config, orderId);
    if (!status) {
      return json({ orderId, state: 'not_found' } satisfies PaymentStatusResponse, 404);
    }
    const body: PaymentStatusResponse = {
      orderId,
      state: paymentState(status),
      amount: status.grossAmount,
      paymentType: status.paymentType,
    };
    return json(body);
  } catch (error) {
    console.error('payment-status: Midtrans status request failed', error);
    return json({ error: 'The payment service didn’t respond. Please try again.' } satisfies PaymentErrorResponse, 502);
  }
}
