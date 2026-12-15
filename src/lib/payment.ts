// Browser side of checkout: talks to the payment functions and opens the Midtrans Snap window.
import {
  ORDER_STATUS_PATH,
  PAYMENT_API,
  type CreatePaymentResponse,
  type OrderErrors,
  type OrderRequest,
  type PaymentErrorResponse,
  type PaymentStatusResponse,
} from './checkout';

interface SnapCallbacks {
  onSuccess?: () => void;
  onPending?: () => void;
  onError?: () => void;
  onClose?: () => void;
}

interface Snap {
  pay(token: string, callbacks?: SnapCallbacks): void;
}

declare global {
  interface Window {
    snap?: Snap;
  }
}

const SNAP_JS = {
  sandbox: 'https://app.sandbox.midtrans.com/snap/snap.js',
  production: 'https://app.midtrans.com/snap/snap.js',
} as const;

export class PaymentError extends Error {
  readonly fields?: OrderErrors;

  constructor(message: string, fields?: OrderErrors) {
    super(message);
    this.name = 'PaymentError';
    this.fields = fields;
  }
}

async function readJson(response: Response): Promise<Record<string, unknown> | null> {
  try {
    const data: unknown = await response.json();
    return data !== null && typeof data === 'object' ? (data as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Ask the server to open a Midtrans transaction for the order. */
export async function startPayment(order: OrderRequest): Promise<CreatePaymentResponse> {
  let response: Response;
  try {
    response = await fetch(PAYMENT_API.create, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order),
    });
  } catch {
    throw new PaymentError('We couldn’t reach the payment service. Check your connection and try again.');
  }
  const data = await readJson(response);
  if (!response.ok || typeof data?.token !== 'string') {
    const failure = data as Partial<PaymentErrorResponse> | null;
    throw new PaymentError(failure?.error ?? 'Payment couldn’t start. Please try again in a moment.', failure?.fields);
  }
  return data as unknown as CreatePaymentResponse;
}

/** Order status as Midtrans reports it, checked on the server. */
export async function getPaymentStatus(orderId: string): Promise<PaymentStatusResponse> {
  const response = await fetch(`${PAYMENT_API.status}?order_id=${encodeURIComponent(orderId)}`);
  const data = await readJson(response);
  if (typeof data?.state !== 'string') {
    throw new PaymentError((data as Partial<PaymentErrorResponse> | null)?.error ?? 'Payment status couldn’t be checked.');
  }
  return data as unknown as PaymentStatusResponse;
}

let snapLoading: Promise<Snap> | null = null;

/** Load Midtrans snap.js once, for the environment the server's keys belong to. */
export function loadSnap(clientKey: string, production: boolean): Promise<Snap> {
  if (window.snap) {
    return Promise.resolve(window.snap);
  }
  snapLoading ??= new Promise<Snap>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = production ? SNAP_JS.production : SNAP_JS.sandbox;
    script.dataset.clientKey = clientKey;
    script.async = true;
    const failed = () => {
      script.remove();
      snapLoading = null;
      reject(
        new PaymentError(
          'The payment window couldn’t load. Check your connection or pause content blockers for this site, then try again.',
        ),
      );
    };
    script.onload = () => (window.snap ? resolve(window.snap) : failed());
    script.onerror = failed;
    document.head.appendChild(script);
  });
  return snapLoading;
}

export type SnapOutcome = 'success' | 'pending' | 'error' | 'closed';

/** Open the Snap payment window and resolve with how the buyer left it. */
export function payWithSnap(snap: Snap, token: string): Promise<SnapOutcome> {
  return new Promise((resolve) => {
    snap.pay(token, {
      onSuccess: () => resolve('success'),
      onPending: () => resolve('pending'),
      onError: () => resolve('error'),
      onClose: () => resolve('closed'),
    });
  });
}

export function orderStatusUrl(orderId: string): string {
  return `${ORDER_STATUS_PATH}?order_id=${encodeURIComponent(orderId)}`;
}

/** What the buyer ordered, kept for this tab so the order page can show it; Midtrans's status API doesn't return it. */
export interface OrderSummary {
  slug: string;
  productName: string;
  quantity: number;
  pickupLocation: string;
  pickupDate: string;
}

const summaryKey = (orderId: string) => `perennialhaven:order:${orderId}`;

export function rememberOrder(orderId: string, summary: OrderSummary): void {
  try {
    sessionStorage.setItem(summaryKey(orderId), JSON.stringify(summary));
  } catch {
    // Storage blocked: the order page shows the payment without the item details.
  }
}

export function recallOrder(orderId: string): OrderSummary | null {
  try {
    const stored = sessionStorage.getItem(summaryKey(orderId));
    return stored ? (JSON.parse(stored) as OrderSummary) : null;
  } catch {
    return null;
  }
}
