import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CONTACT_LINK } from '../data/studio';
import { formatRupiah, type PaymentState, type PaymentStatusResponse } from '../lib/checkout';
import { getPaymentStatus, recallOrder } from '../lib/payment';
import { button, containerNarrow, pageHeader, textLink } from '../styles/ui';

/** While a payment is pending, check again every 5 s for about 5 minutes, e.g. while the buyer pays a QRIS code. */
const AUTO_CHECK_MS = 5000;
const AUTO_CHECKS = 60;

const PAYMENT_TYPE_LABELS: Record<string, string> = {
  qris: 'QRIS',
  other_qris: 'QRIS',
  gopay: 'GoPay',
  shopeepay: 'ShopeePay',
  bank_transfer: 'Bank transfer',
  echannel: 'Mandiri Bill',
  permata_va: 'Permata virtual account',
  credit_card: 'Card',
  cstore: 'Convenience store',
};

function paymentTypeLabel(type: string): string {
  const label = PAYMENT_TYPE_LABELS[type] ?? type.replaceAll('_', ' ');
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function formatPickupDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

type ViewState = PaymentState | 'checking' | 'error';

const COPY: Record<ViewState, { title: string; body: string }> = {
  checking: { title: 'Checking your payment…', body: 'This takes a moment.' },
  paid: {
    title: 'Payment received',
    body: 'Thank you! Keep this order number for pick-up, and contact us if anything changes.',
  },
  pending: {
    title: 'Waiting for your payment',
    body: 'Finish paying with the instructions from Midtrans, such as your QRIS code or virtual account number. This page updates once the payment arrives.',
  },
  failed: {
    title: 'Payment not completed',
    body: 'The payment was cancelled, declined or expired, so this order isn’t paid. You can place the order again.',
  },
  refunded: {
    title: 'Payment refunded',
    body: 'The payment for this order was refunded. Contact us if you have any questions.',
  },
  not_found: {
    title: 'Order not found',
    body: 'We couldn’t find a payment for this order number. If you closed the payment window before choosing how to pay, no order was placed.',
  },
  error: {
    title: 'Couldn’t check your payment',
    body: 'The payment service didn’t respond. This doesn’t affect your payment; please try again in a moment.',
  },
};

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b border-rule py-[0.8rem] text-sm">
      <dt className="text-brown">{label}</dt>
      <dd className="text-right font-medium text-ink tabular-nums">{children}</dd>
    </div>
  );
}

export function OrderStatusPage() {
  const [params] = useSearchParams();
  const orderId = params.get('order_id')?.trim() ?? '';
  const [result, setResult] = useState<{ orderId: string; status: PaymentStatusResponse | 'error' } | null>(null);
  const [checks, setChecks] = useState(0);
  const [checking, setChecking] = useState(false);
  const summary = useMemo(() => (orderId ? recallOrder(orderId) : null), [orderId]);

  useEffect(() => {
    if (!orderId) {
      return;
    }
    let active = true;
    getPaymentStatus(orderId)
      .then((status) => {
        if (active) {
          setResult({ orderId, status });
        }
      })
      .catch(() => {
        if (active) {
          setResult({ orderId, status: 'error' });
        }
      })
      .finally(() => {
        if (active) {
          setChecking(false);
        }
      });
    return () => {
      active = false;
    };
  }, [orderId, checks]);

  const current = result?.orderId === orderId ? result.status : null;
  const state: ViewState = !orderId
    ? 'not_found'
    : current === null
      ? 'checking'
      : current === 'error'
        ? 'error'
        : current.state;

  useEffect(() => {
    if (state !== 'pending' || checks >= AUTO_CHECKS) {
      return;
    }
    const timer = window.setTimeout(() => setChecks((count) => count + 1), AUTO_CHECK_MS);
    return () => window.clearTimeout(timer);
  }, [state, checks]);

  const copy = COPY[state];

  useEffect(() => {
    document.title = `${copy.title.replace('…', '')} | PerennialHaven`;
  }, [copy]);

  function checkAgain() {
    setChecking(true);
    setChecks((count) => count + 1);
  }

  const status = current !== null && current !== 'error' ? current : null;
  const showDetails = state === 'paid' || state === 'pending' || state === 'failed' || state === 'refunded';

  return (
    <section className="pt-[calc(var(--spacing-nav)+clamp(3rem,6vw,5rem))] pb-section-lg">
      <div className={containerNarrow}>
        <div role="status" aria-live="polite" aria-busy={state === 'checking'}>
          {orderId ? <p className="mb-3 text-sm font-medium text-brown">Order {orderId}</p> : null}
          <h1 className={pageHeader.title}>{copy.title}</h1>
          <p className="mt-4 text-lead leading-[1.55] text-brown">{copy.body}</p>
        </div>

        {showDetails ? (
          <dl className="mt-8 border-t border-rule">
            <DetailRow label="Order number">{orderId}</DetailRow>
            {summary ? (
              <>
                <DetailRow label="Arrangement">
                  {summary.productName} × {summary.quantity}
                </DetailRow>
                <DetailRow label="Pick-up">
                  {summary.pickupLocation}, {formatPickupDate(summary.pickupDate)}
                </DetailRow>
              </>
            ) : null}
            {status?.amount ? <DetailRow label="Amount">{formatRupiah(status.amount)}</DetailRow> : null}
            {status?.paymentType ? (
              <DetailRow label="Payment method">{paymentTypeLabel(status.paymentType)}</DetailRow>
            ) : null}
          </dl>
        ) : null}

        <div className="mt-8 flex flex-wrap items-center gap-3">
          {state === 'pending' || state === 'error' ? (
            <button type="button" className={button.primary} onClick={checkAgain} disabled={checking}>
              {checking ? 'Checking…' : 'Check again'}
            </button>
          ) : null}
          {state === 'failed' && summary ? (
            <Link to={`/checkout/${summary.slug}`} className={button.primary}>
              Order again
            </Link>
          ) : null}
          <Link to="/collections" className={state === 'paid' ? button.primary : button.outline}>
            Back to Collections
          </Link>
          <a href={CONTACT_LINK.href} target="_blank" rel="noopener noreferrer" className={textLink}>
            Contact us
            <span className="sr-only"> (opens Linktree in a new tab)</span>
          </a>
        </div>
      </div>
    </section>
  );
}
