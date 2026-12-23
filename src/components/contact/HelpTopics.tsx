import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { PRODUCTS } from '../../data/products';
import { CONTACT_LINK, STUDIO_LOCATIONS } from '../../data/studio';
import { fixedPrice } from '../../lib/checkout';
import { textLink } from '../../styles/ui';

const inlineLink = 'font-medium text-forest underline decoration-1 underline-offset-[0.2em] transition-colors hover:text-brown';

// Two arrangements that can be paid online, named in the first answer.
const PAYABLE_EXAMPLES = PRODUCTS.filter((product) => fixedPrice(product.priceLabel) !== null)
  .slice(0, 2)
  .map((product) => product.name);

const LinktreeLink = ({ children }: { children: ReactNode }) => (
  <a href={CONTACT_LINK.href} target="_blank" rel="noopener noreferrer" className={inlineLink}>
    {children}
    <span className="sr-only"> (opens Linktree in a new tab)</span>
  </a>
);

/** Answers built only from what the site already does: ordering, Midtrans payment, pick-up points, order page. */
const TOPICS: { question: string; answer: ReactNode }[] = [
  {
    question: 'How do I order?',
    answer: (
      <>
        <p>
          Arrangements with a fixed price, such as {PAYABLE_EXAMPLES.join(' or ')}, can be paid for online: press
          Order Now on the arrangement, fill in your details, choose a pick-up point and date, then pay.
        </p>
        <p>
          Arrangements priced “Mulai dari …” or on request are made to order. Their Order Now copies an order
          message and opens our <LinktreeLink>links page</LinktreeLink>, so you can agree the details with us first.
        </p>
        <Link to="/collections" className={textLink}>
          Explore Collection
        </Link>
      </>
    ),
  },
  {
    question: 'How can I pay?',
    answer: (
      <p>
        Online orders are paid through Midtrans, a payment provider. Its payment window lists the payment methods
        available for your order, and you choose one there.
      </p>
    ),
  },
  {
    question: 'Where do I pick up my order?',
    answer: (
      <>
        <p>You choose a pick-up point and date when you order:</p>
        <ul className="list-disc pl-5">
          {STUDIO_LOCATIONS.map((location) => (
            <li key={location.name}>
              {location.name}
              {location.pickupDays && location.note ? ` (${location.note} only)` : ''}
            </li>
          ))}
        </ul>
      </>
    ),
  },
  {
    question: 'How do I know my payment went through?',
    answer: (
      <p>
        After paying, you’re taken to your order page, which checks the payment with Midtrans. Keep the order number
        shown there (it starts with PH-) and include it if you message us about the order.
      </p>
    ),
  },
  {
    question: 'Can I ask for something that isn’t in the catalogue?',
    answer: (
      <p>
        Yes. Send us a message below, or reach us through our <LinktreeLink>links page</LinktreeLink>, with what you
        have in mind.
      </p>
    ),
  },
  {
    question: 'How do I leave a review?',
    answer: (
      <p>
        Write a few words about your flowers on the{' '}
        <Link to="/reviews" className={inlineLink}>
          Reviews page
        </Link>
        . Reviews appear straight away.
      </p>
    ),
  },
];

/** Common questions as disclosure rows: each opens with a click, Enter or Space. */
export function HelpTopics() {
  return (
    <div className="border-t border-rule">
      {TOPICS.map((topic) => (
        <details key={topic.question} className="group border-b border-rule">
          <summary className="flex min-h-11 list-none items-center justify-between gap-4 py-4 font-display text-h3 leading-[1.25] text-forest transition-colors hover:text-forest-hover [&::-webkit-details-marker]:hidden">
            {topic.question}
            <svg
              viewBox="0 0 20 20"
              className="size-5 shrink-0 text-forest transition-transform group-open:rotate-45 motion-reduce:transition-none"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M10 4v12M4 10h12" />
            </svg>
          </summary>
          <div className="flex max-w-[62ch] flex-col items-start gap-3 pb-5 leading-[1.7] text-ink">{topic.answer}</div>
        </details>
      ))}
    </div>
  );
}
