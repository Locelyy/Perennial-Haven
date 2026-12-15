// Checkout rules shared by the browser and the payment functions in netlify/functions,
// so the price charged and the checks applied are the same on both sides.
import { getProductBySlug, type Product } from '../data/products';
import { STUDIO_LOCATIONS, type StudioLocation } from '../data/studio';

export const MAX_QUANTITY = 10;
/** Notes travel in a Midtrans custom field (255 characters at most) after a "Notes: " label. */
export const NOTES_MAX_LENGTH = 240;
const NAME_MAX_LENGTH = 80;
const EMAIL_MAX_LENGTH = 254;

/** The studio is in Surabaya, so "today" and pick-up dates follow WIB. */
export const STUDIO_TIME_ZONE = 'Asia/Jakarta';

export const PAYMENT_API = {
  create: '/.netlify/functions/create-payment',
  status: '/.netlify/functions/payment-status',
} as const;

/** Page Midtrans sends buyers back to; it appends ?order_id=…. */
export const ORDER_STATUS_PATH = '/order/status';

/** Order ids the payment functions create, e.g. PH-MJ5Z3K1A-1X9QF2. */
export const ORDER_ID_PATTERN = /^PH-[A-Z0-9]{1,20}-[A-Z0-9]{1,20}$/;

/** Whole-rupiah price of a fixed-price label such as "Rp150.000"; null for "Mulai dari …" or "Price on request". */
export function fixedPrice(priceLabel: string): number | null {
  const match = /^Rp\s?(\d{1,3}(?:\.\d{3})*)$/i.exec(priceLabel.trim());
  return match ? Number(match[1].replaceAll('.', '')) : null;
}

/** Catalogue product that can be paid online, with its unit price; undefined when its price isn't fixed. */
export function getPayableProduct(slug: string): { product: Product; unitPrice: number } | undefined {
  const product = getProductBySlug(slug);
  const unitPrice = product ? fixedPrice(product.priceLabel) : null;
  return product && unitPrice ? { product, unitPrice } : undefined;
}

/** Rupiah in the catalogue's style: 150000 → "Rp150.000". */
export function formatRupiah(amount: number): string {
  return `Rp${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(amount)}`;
}

/** Today's date in Surabaya as YYYY-MM-DD. */
export function todayInStudio(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: STUDIO_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export const PICKUP_LOCATIONS: readonly StudioLocation[] = STUDIO_LOCATIONS;

function isPickupDay(location: StudioLocation, isoDate: string): boolean {
  return !location.pickupDays || location.pickupDays.includes(new Date(`${isoDate}T00:00:00Z`).getUTCDay());
}

function isCalendarDate(isoDate: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return false;
  }
  const date = new Date(`${isoDate}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(isoDate);
}

export interface OrderRequest {
  slug: string;
  quantity: number;
  name: string;
  /** WhatsApp number, separators removed. */
  phone: string;
  email: string;
  /** Name of one of PICKUP_LOCATIONS. */
  pickupLocation: string;
  /** YYYY-MM-DD in Surabaya time. */
  pickupDate: string;
  notes: string;
}

export type OrderField = Exclude<keyof OrderRequest, 'slug'>;
export type OrderErrors = Partial<Record<OrderField, string>>;

/** Fields in the order they appear on the checkout form. */
export const ORDER_FIELDS: readonly OrderField[] = [
  'quantity',
  'name',
  'phone',
  'email',
  'pickupLocation',
  'pickupDate',
  'notes',
];

export type OrderValidation = { ok: true; order: OrderRequest } | { ok: false; errors: OrderErrors };

/** Check an order as typed in the form or as received by the server. */
export function validateOrder(input: unknown, today: string): OrderValidation {
  const raw = (input !== null && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const text = (key: string) => (typeof raw[key] === 'string' ? raw[key].trim() : '');
  const errors: OrderErrors = {};

  const quantity = Number(raw.quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
    errors.quantity = `Choose a quantity from 1 to ${MAX_QUANTITY}.`;
  }

  const name = text('name').replace(/\s+/g, ' ');
  if (!name) {
    errors.name = 'Enter your name.';
  } else if (name.length > NAME_MAX_LENGTH) {
    errors.name = `Use ${NAME_MAX_LENGTH} characters or fewer.`;
  }

  const phone = text('phone').replace(/[\s().-]/g, '');
  if (!/^\+?\d{9,15}$/.test(phone)) {
    errors.phone = 'Enter a WhatsApp number, such as 0812 3456 7890.';
  }

  const email = text('email');
  if (email.length > EMAIL_MAX_LENGTH || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter an email address, such as name@example.com.';
  }

  const pickupLocation = text('pickupLocation');
  const location = PICKUP_LOCATIONS.find((item) => item.name === pickupLocation);
  if (!location) {
    errors.pickupLocation = 'Choose where to pick up your order.';
  }

  const pickupDate = text('pickupDate');
  if (!isCalendarDate(pickupDate)) {
    errors.pickupDate = 'Choose a pick-up date.';
  } else if (pickupDate < today) {
    errors.pickupDate = 'Choose today or a later date.';
  } else if (location && !isPickupDay(location, pickupDate)) {
    errors.pickupDate = `Pick-up at ${location.name} is ${location.note ?? 'not available that day'} only.`;
  }

  const notes = text('notes');
  if (notes.length > NOTES_MAX_LENGTH) {
    errors.notes = `Use ${NOTES_MAX_LENGTH} characters or fewer.`;
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    order: { slug: text('slug'), quantity, name, phone, email, pickupLocation, pickupDate, notes },
  };
}

export interface CreatePaymentResponse {
  orderId: string;
  /** Snap token for window.snap.pay. */
  token: string;
  /** Public Midtrans client key that snap.js needs. */
  clientKey: string;
  /** Whether the keys are production keys; picks the matching snap.js. */
  production: boolean;
}

export type PaymentState = 'paid' | 'pending' | 'failed' | 'refunded' | 'not_found';

export interface PaymentStatusResponse {
  orderId: string;
  state: PaymentState;
  /** Amount in rupiah. */
  amount?: number;
  /** Midtrans payment_type, such as "qris" or "bank_transfer". */
  paymentType?: string;
}

export interface PaymentErrorResponse {
  error: string;
  fields?: OrderErrors;
}
