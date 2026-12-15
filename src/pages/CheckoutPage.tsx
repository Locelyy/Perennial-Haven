import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getProductBySlug } from '../data/products';
import {
  MAX_QUANTITY,
  NOTES_MAX_LENGTH,
  ORDER_FIELDS,
  PICKUP_LOCATIONS,
  formatRupiah,
  getPayableProduct,
  todayInStudio,
  validateOrder,
  type CreatePaymentResponse,
  type OrderErrors,
  type OrderField,
} from '../lib/checkout';
import {
  PaymentError,
  loadSnap,
  orderStatusUrl,
  payWithSnap,
  rememberOrder,
  startPayment,
} from '../lib/payment';
import { OrderNowLink } from '../components/common/OrderNowLink';
import { button, containerNarrow, field, pageHeader, textLink } from '../styles/ui';

type FormValues = Record<OrderField, string>;
type Phase = 'idle' | 'starting' | 'paying';

const EMPTY_FORM: FormValues = {
  quantity: '1',
  name: '',
  phone: '',
  email: '',
  pickupLocation: '',
  pickupDate: '',
  notes: '',
};

const fieldId = (name: OrderField) => `checkout-${name}`;
const errorId = (name: OrderField) => `checkout-${name}-error`;
const hintId = (name: OrderField) => `checkout-${name}-hint`;

/** Accessibility props tying a control to its hint and error message. */
function describe(name: OrderField, errors: OrderErrors, hasHint = false) {
  const ids = [hasHint ? hintId(name) : '', errors[name] ? errorId(name) : ''].filter(Boolean);
  return {
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': ids.length > 0 ? ids.join(' ') : undefined,
  };
}

function FieldError({ name, errors }: { name: OrderField; errors: OrderErrors }) {
  const message = errors[name];
  if (!message) {
    return null;
  }
  return (
    <p id={errorId(name)} className={field.error}>
      <svg viewBox="0 0 16 16" className="mt-[0.2rem] size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <circle cx="8" cy="8" r="6.75" />
        <path d="M8 4.5v4.25M8 11.1v.4" strokeLinecap="round" />
      </svg>
      {message}
    </p>
  );
}

const pageSection = 'pt-[calc(var(--spacing-nav)+clamp(1.75rem,3.5vw,2.75rem))] pb-section-lg';
const noticeBox = 'max-w-none rounded-md border border-rule bg-sage-soft px-4 py-3 text-sm leading-[1.5] text-ink';

export function CheckoutPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const payable = getPayableProduct(slug);
  const product = payable?.product ?? getProductBySlug(slug);

  const [values, setValues] = useState<FormValues>(EMPTY_FORM);
  const [errors, setErrors] = useState<OrderErrors>({});
  const [phase, setPhase] = useState<Phase>('idle');
  const [notice, setNotice] = useState<{ tone: 'error' | 'info'; text: string } | null>(null);
  // The Snap transaction already opened for these exact details, reused if the buyer closes the window and pays again.
  const opened = useRef<{ fingerprint: string; payment: CreatePaymentResponse } | null>(null);
  // Field to focus after the next render: a disabled field (form still busy) can't take focus yet.
  const [focusRequest, setFocusRequest] = useState<{ field: OrderField } | null>(null);

  useEffect(() => {
    if (focusRequest) {
      document.getElementById(fieldId(focusRequest.field))?.focus();
    }
  }, [focusRequest]);

  useEffect(() => {
    document.title = product ? `Checkout: ${product.name} | PerennialHaven` : 'Checkout | PerennialHaven';
  }, [product]);

  if (!product) {
    return (
      <section className={pageSection}>
        <div className={containerNarrow}>
          <h1 className={pageHeader.title}>Arrangement not found</h1>
          <p className="mt-4 mb-7 text-brown">
            The requested arrangement does not exist in the PerennialHaven catalogue.
          </p>
          <Link to="/collections" className={button.primary}>
            Back to Collections
          </Link>
        </div>
      </section>
    );
  }

  if (!payable) {
    // "Mulai dari …" and "Price on request" items have no final price to charge yet.
    return (
      <section className={pageSection}>
        <div className={containerNarrow}>
          <h1 className={pageHeader.title}>{product.name} is made to order</h1>
          <p className="mt-4 mb-7 text-brown">
            Its price ({product.priceLabel}) depends on what you choose, so message us to agree the details first.
          </p>
          <div className="flex flex-wrap gap-3">
            <OrderNowLink product={product} />
            <Link to={`/collections/${product.slug}`} className={button.outline}>
              Back to {product.name}
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const { unitPrice } = payable;
  const busy = phase !== 'idle';
  const today = todayInStudio();
  const total = unitPrice * (Number(values.quantity) || 1);
  const selectedLocation = PICKUP_LOCATIONS.find((location) => location.name === values.pickupLocation);

  function update(name: OrderField, value: string) {
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => {
      const next = { ...previous };
      delete next[name];
      if (name === 'pickupLocation') {
        // A different pick-up point can make the chosen date valid or invalid.
        delete next.pickupDate;
      }
      return next;
    });
  }

  function showErrors(found: OrderErrors) {
    setErrors(found);
    const first = ORDER_FIELDS.find((name) => found[name]);
    if (first) {
      setFocusRequest({ field: first });
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !product || !payable) {
      return;
    }

    const result = validateOrder({ ...values, slug }, todayInStudio());
    if (!result.ok) {
      setNotice(null);
      showErrors(result.errors);
      return;
    }
    const { order } = result;
    const fingerprint = JSON.stringify(order);

    setErrors({});
    setNotice(null);
    setPhase('starting');
    try {
      let payment = opened.current?.fingerprint === fingerprint ? opened.current.payment : null;
      if (!payment) {
        payment = await startPayment(order);
        opened.current = { fingerprint, payment };
        rememberOrder(payment.orderId, {
          slug: product.slug,
          productName: product.name,
          quantity: order.quantity,
          pickupLocation: order.pickupLocation,
          pickupDate: order.pickupDate,
        });
      }

      const snap = await loadSnap(payment.clientKey, payment.production);
      setPhase('paying');
      const outcome = await payWithSnap(snap, payment.token);
      if (outcome === 'closed') {
        setPhase('idle');
        setNotice({
          tone: 'info',
          text: 'The payment window was closed before the payment finished. Press Pay to continue where you left off.',
        });
        return;
      }
      navigate(orderStatusUrl(payment.orderId));
    } catch (error) {
      setPhase('idle');
      if (error instanceof PaymentError && error.fields) {
        showErrors(error.fields);
      }
      setNotice({
        tone: 'error',
        text: error instanceof Error ? error.message : 'Payment couldn’t start. Please try again in a moment.',
      });
    }
  }

  const image = product.images[0];

  return (
    <section className={pageSection}>
      <div className={containerNarrow}>
        <nav className="mb-[clamp(1.25rem,2.5vw,2rem)] flex items-center gap-[0.65rem]" aria-label="Breadcrumb">
          <Link to="/collections" className={textLink}>
            Collections
          </Link>
          <span className="text-brown" aria-hidden="true">
            /
          </span>
          <Link to={`/collections/${product.slug}`} className={textLink}>
            {product.name}
          </Link>
        </nav>

        <h1 className={pageHeader.title}>Checkout</h1>
        <p className={pageHeader.lead}>Pay online, then pick up your flowers at the point and date you choose.</p>

        <form className="mt-[clamp(1.75rem,3.5vw,2.5rem)]" onSubmit={handleSubmit} noValidate aria-busy={busy}>
          <fieldset disabled={busy} className="flex min-w-0 flex-col gap-[clamp(2rem,4vw,2.75rem)]">
            <section className="flex flex-wrap items-center gap-x-5 gap-y-4 border-y border-rule py-5" aria-labelledby="checkout-item-heading">
              <img
                src={image.src}
                alt=""
                className={`size-24 shrink-0 rounded-md border border-rule bg-sage-soft ${image.fit === 'contain' ? 'object-contain p-2' : 'object-cover'}`}
              />
              <div className="flex min-w-[10rem] flex-1 flex-col gap-1">
                <h2 id="checkout-item-heading" className="text-h3 leading-[1.2]">
                  {product.name}
                </h2>
                {product.size ? <p className="text-sm text-brown">{product.size}</p> : null}
                <p className="text-sm text-ink tabular-nums">{formatRupiah(unitPrice)} each</p>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={fieldId('quantity')} className={field.label}>
                  Quantity
                </label>
                <select
                  id={fieldId('quantity')}
                  value={values.quantity}
                  onChange={(event) => update('quantity', event.target.value)}
                  className={`${field.control} w-24`}
                  {...describe('quantity', errors)}
                >
                  {Array.from({ length: MAX_QUANTITY }, (_, index) => index + 1).map((count) => (
                    <option key={count} value={count}>
                      {count}
                    </option>
                  ))}
                </select>
              </div>
              <div className="basis-full empty:hidden">
                <FieldError name="quantity" errors={errors} />
              </div>
            </section>

            <section className="flex flex-col gap-5" aria-labelledby="checkout-details-heading">
              <h2 id="checkout-details-heading" className={field.heading}>
                Your details
              </h2>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={fieldId('name')} className={field.label}>
                  Name
                </label>
                <input
                  id={fieldId('name')}
                  type="text"
                  autoComplete="name"
                  value={values.name}
                  onChange={(event) => update('name', event.target.value)}
                  className={field.control}
                  {...describe('name', errors)}
                />
                <FieldError name="name" errors={errors} />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={fieldId('phone')} className={field.label}>
                    WhatsApp number
                  </label>
                  <input
                    id={fieldId('phone')}
                    type="tel"
                    autoComplete="tel"
                    inputMode="tel"
                    placeholder="0812 3456 7890"
                    value={values.phone}
                    onChange={(event) => update('phone', event.target.value)}
                    className={field.control}
                    {...describe('phone', errors)}
                  />
                  <FieldError name="phone" errors={errors} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={fieldId('email')} className={field.label}>
                    Email
                  </label>
                  <input
                    id={fieldId('email')}
                    type="email"
                    autoComplete="email"
                    value={values.email}
                    onChange={(event) => update('email', event.target.value)}
                    className={field.control}
                    {...describe('email', errors, true)}
                  />
                  <p id={hintId('email')} className={field.hint}>
                    For your payment receipt.
                  </p>
                  <FieldError name="email" errors={errors} />
                </div>
              </div>
            </section>

            <section className="flex flex-col gap-5" aria-labelledby="checkout-pickup-heading">
              <h2 id="checkout-pickup-heading" className={field.heading}>
                Pick-up
              </h2>
              <fieldset className="min-w-0">
                <legend className={`${field.label} mb-2`}>Pick-up point</legend>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {PICKUP_LOCATIONS.map((location, index) => (
                    <label
                      key={location.name}
                      className="flex min-h-11 cursor-pointer items-start gap-3 rounded-sm border border-control-border bg-white px-4 py-3 transition-[border-color,box-shadow,background-color] has-checked:border-forest has-checked:bg-sage-soft has-checked:shadow-[inset_0_0_0_1px_var(--color-forest)]"
                    >
                      <input
                        id={index === 0 ? fieldId('pickupLocation') : undefined}
                        type="radio"
                        name="pickupLocation"
                        value={location.name}
                        checked={values.pickupLocation === location.name}
                        onChange={() => update('pickupLocation', location.name)}
                        className="mt-[0.2rem] size-4 shrink-0 scroll-mt-[calc(var(--spacing-nav)+3rem)] accent-forest"
                        {...describe('pickupLocation', errors)}
                      />
                      <span className="flex flex-col">
                        <span className="text-sm leading-[1.4] font-medium text-ink">{location.name}</span>
                        {location.note ? <span className="text-sm leading-[1.4] text-brown">{location.note}</span> : null}
                      </span>
                    </label>
                  ))}
                </div>
                <div className="mt-2 empty:hidden">
                  <FieldError name="pickupLocation" errors={errors} />
                </div>
              </fieldset>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={fieldId('pickupDate')} className={field.label}>
                  Pick-up date
                </label>
                <input
                  id={fieldId('pickupDate')}
                  type="date"
                  min={today}
                  value={values.pickupDate}
                  onChange={(event) => update('pickupDate', event.target.value)}
                  className={`${field.control} sm:max-w-[16rem]`}
                  {...describe('pickupDate', errors, Boolean(selectedLocation?.pickupDays))}
                />
                {selectedLocation?.pickupDays ? (
                  <p id={hintId('pickupDate')} className={field.hint}>
                    {selectedLocation.name} pick-up: {selectedLocation.note}.
                  </p>
                ) : null}
                <FieldError name="pickupDate" errors={errors} />
              </div>
            </section>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={fieldId('notes')} className={field.label}>
                Notes <span className="font-normal text-brown">(optional)</span>
              </label>
              <p id={hintId('notes')} className={field.hint}>
                Shade preference, a card message, or anything else we should know.
              </p>
              <textarea
                id={fieldId('notes')}
                rows={3}
                maxLength={NOTES_MAX_LENGTH}
                value={values.notes}
                onChange={(event) => update('notes', event.target.value)}
                className={`${field.control} resize-y`}
                {...describe('notes', errors, true)}
              />
              <p className="text-right text-sm text-brown tabular-nums" aria-hidden="true">
                {values.notes.length}/{NOTES_MAX_LENGTH}
              </p>
              <FieldError name="notes" errors={errors} />
            </div>
          </fieldset>

          <div className="mt-[clamp(1.5rem,3vw,2rem)] flex flex-col gap-4 border-t border-rule pt-6">
            <dl className="flex items-baseline justify-between gap-4">
              <dt className="font-medium text-ink">Total</dt>
              <dd className="text-[length:clamp(1.125rem,1.8vw,1.375rem)] font-medium text-forest tabular-nums">{formatRupiah(total)}</dd>
            </dl>

            {/* Kept mounted so screen readers announce the notice when it appears. */}
            <div role="status" className="empty:hidden">
              {notice?.tone === 'info' ? <p className={noticeBox}>{notice.text}</p> : null}
            </div>
            {notice?.tone === 'error' ? (
              <p role="alert" className={noticeBox}>
                {notice.text}
              </p>
            ) : null}

            <button type="submit" className={`${button.primary} w-full`} disabled={busy}>
              {phase === 'starting'
                ? 'Starting payment…'
                : phase === 'paying'
                  ? 'Payment window open…'
                  : `Pay ${formatRupiah(total)}`}
            </button>
            <p className={field.hint}>
              Payment is processed securely by Midtrans. You’ll choose how to pay in the next step.
            </p>
          </div>
        </form>
      </div>
    </section>
  );
}
