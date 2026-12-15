import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import type { Product } from '../../data/products';
import { CONTACT_LINK } from '../../data/studio';
import { fixedPrice } from '../../lib/checkout';
import { buildOrderMessage, copyText } from '../../lib/orderMessage';
import { button } from '../../styles/ui';

export interface OrderNowLinkProps {
  product: Pick<Product, 'slug' | 'name' | 'size' | 'priceLabel'>;
  variant?: keyof typeof button;
  className?: string;
}

const NOTICE_MS = 6000;

/**
 * "Order Now": fixed-price items go to checkout to be paid online through Midtrans.
 * Items priced "Mulai dari …" or on request have no final price yet, so for those it copies
 * a ready-made order message and opens the studio's Linktree in a new tab to paste it.
 */
export function OrderNowLink({ product, variant = 'primary', className = '' }: OrderNowLinkProps) {
  if (fixedPrice(product.priceLabel) !== null) {
    return (
      <Link
        to={`/checkout/${product.slug}`}
        className={`${button[variant]} ${className}`.trim()}
        aria-label={`Order Now: ${product.name}`}
      >
        Order Now
      </Link>
    );
  }
  return <OrderByMessageLink product={product} variant={variant} className={className} />;
}

function OrderByMessageLink({ product, variant = 'primary', className = '' }: OrderNowLinkProps) {
  const [notice, setNotice] = useState<'copied' | 'failed' | null>(null);

  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = window.setTimeout(() => setNotice(null), NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [notice]);

  return (
    <>
      <a
        href={CONTACT_LINK.href}
        target="_blank"
        rel="noopener noreferrer"
        className={`${button[variant]} ${className}`.trim()}
        aria-label={`Order Now: ${product.name} (copies an order message and opens Linktree in a new tab)`}
        onClick={() => {
          void copyText(buildOrderMessage(product)).then((ok) => setNotice(ok ? 'copied' : 'failed'));
        }}
      >
        Order Now
        <span aria-hidden="true">↗</span>
      </a>
      {notice
        ? createPortal(
            <div
              role="status"
              className="fixed inset-x-0 bottom-5 z-250 mx-auto w-[min(26rem,calc(100%-2.5rem))] rounded-md border border-rule bg-ivory px-5 py-4 text-sm leading-[1.5] text-ink shadow-subtle"
            >
              {notice === 'copied' ? (
                <>
                  <p className="font-medium text-forest">Order message copied</p>
                  <p className="mt-1 text-brown">Paste it into the chat when you contact us.</p>
                </>
              ) : (
                <>
                  <p className="font-medium text-forest">Couldn’t copy the message</p>
                  <p className="mt-1 text-brown">Send us: “{buildOrderMessage(product)}”</p>
                </>
              )}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
