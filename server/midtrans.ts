// Server-only Midtrans client for the payment functions. The server key never leaves this side.
import type { PaymentState } from '../src/lib/checkout';

export interface MidtransConfig {
  serverKey: string;
  clientKey: string;
  production: boolean;
}

const ENDPOINTS = {
  sandbox: { snap: 'https://app.sandbox.midtrans.com/snap/v1/transactions', api: 'https://api.sandbox.midtrans.com' },
  production: { snap: 'https://app.midtrans.com/snap/v1/transactions', api: 'https://api.midtrans.com' },
} as const;

/** Netlify cuts functions off at 10 s; give up on Midtrans before that so the buyer gets a clear error. */
const REQUEST_TIMEOUT_MS = 8000;

function readEnv(name: string): string | undefined {
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  return env?.[name]?.trim() || undefined;
}

/** Keys from MIDTRANS_SERVER_KEY, MIDTRANS_CLIENT_KEY and MIDTRANS_PRODUCTION; null until both keys are set. */
export function midtransConfig(): MidtransConfig | null {
  const serverKey = readEnv('MIDTRANS_SERVER_KEY');
  const clientKey = readEnv('MIDTRANS_CLIENT_KEY');
  if (!serverKey || !clientKey) {
    return null;
  }
  return { serverKey, clientKey, production: readEnv('MIDTRANS_PRODUCTION') === 'true' };
}

export class MidtransError extends Error {
  readonly status: number;
  readonly body: string;

  constructor(message: string, status: number, body: string) {
    super(message);
    this.name = 'MidtransError';
    this.status = status;
    this.body = body;
  }
}

function endpoints(config: MidtransConfig) {
  return config.production ? ENDPOINTS.production : ENDPOINTS.sandbox;
}

function headers(config: MidtransConfig): HeadersInit {
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    Authorization: `Basic ${btoa(`${config.serverKey}:`)}`,
  };
}

function parseJson(body: string): Record<string, unknown> | null {
  try {
    const data: unknown = JSON.parse(body);
    return data !== null && typeof data === 'object' ? (data as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** New order id such as PH-MJ5Z3K1A-1X9QF2: time-ordered, with a random part so it can't be guessed. */
export function createOrderId(now = Date.now()): string {
  const random = crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase();
  return `PH-${now.toString(36).toUpperCase()}-${random}`;
}

export interface SnapTransaction {
  transaction_details: { order_id: string; gross_amount: number };
  item_details: { id: string; price: number; quantity: number; name: string }[];
  customer_details: { first_name: string; email: string; phone: string };
  callbacks: { finish: string };
  /** Shown on the order in the Midtrans dashboard. */
  custom_field1?: string;
  custom_field2?: string;
}

/** Create a Snap transaction and return its token. */
export async function createSnapToken(config: MidtransConfig, transaction: SnapTransaction): Promise<string> {
  const response = await fetch(endpoints(config).snap, {
    method: 'POST',
    headers: headers(config),
    body: JSON.stringify(transaction),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const body = await response.text();
  const token = parseJson(body)?.token;
  if (!response.ok || typeof token !== 'string') {
    throw new MidtransError(`Snap answered ${response.status} without a token`, response.status, body);
  }
  return token;
}

export interface TransactionStatus {
  transactionStatus: string;
  fraudStatus?: string;
  grossAmount?: number;
  paymentType?: string;
}

/** Current status of an order from the Midtrans status API; null when Midtrans has no such transaction. */
export async function fetchTransactionStatus(config: MidtransConfig, orderId: string): Promise<TransactionStatus | null> {
  const response = await fetch(`${endpoints(config).api}/v2/${encodeURIComponent(orderId)}/status`, {
    headers: headers(config),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const body = await response.text();
  const data = parseJson(body);
  // Midtrans answers a missing order with status_code "404", sometimes inside an HTTP 200.
  // That also covers a Snap window closed before any payment method was chosen.
  if (response.status === 404 || data?.status_code === '404') {
    return null;
  }
  if (!response.ok || typeof data?.transaction_status !== 'string') {
    throw new MidtransError(`Status API answered ${response.status} without a transaction status`, response.status, body);
  }
  const grossAmount = Number.parseFloat(String(data.gross_amount));
  return {
    transactionStatus: data.transaction_status,
    fraudStatus: typeof data.fraud_status === 'string' ? data.fraud_status : undefined,
    grossAmount: Number.isFinite(grossAmount) ? grossAmount : undefined,
    paymentType: typeof data.payment_type === 'string' ? data.payment_type : undefined,
  };
}

/** What a Midtrans transaction status means for the buyer. */
export function paymentState({ transactionStatus, fraudStatus }: TransactionStatus): PaymentState {
  switch (transactionStatus) {
    case 'settlement':
      return 'paid';
    case 'capture':
      // Card payments: paid once the fraud check accepts; "challenge" waits for review in the dashboard.
      if (fraudStatus === 'deny') {
        return 'failed';
      }
      return fraudStatus === 'challenge' ? 'pending' : 'paid';
    case 'deny':
    case 'cancel':
    case 'expire':
    case 'failure':
      return 'failed';
    case 'refund':
    case 'partial_refund':
    case 'chargeback':
    case 'partial_chargeback':
      return 'refunded';
    default:
      // "pending", "authorize" and any status Midtrans adds later: don't claim it is paid or failed.
      return 'pending';
  }
}

/** JSON response that is never cached. */
export function json(body: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extraHeaders },
  });
}
