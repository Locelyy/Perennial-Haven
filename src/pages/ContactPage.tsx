import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { RevealSection } from '../components/common/RevealSection';
import { ContactForm } from '../components/contact/ContactForm';
import { HelpTopics } from '../components/contact/HelpTopics';
import { CONTACT_LINK } from '../data/studio';
import { ORDER_ID_PATTERN } from '../lib/checkout';
import { button, container, containerNarrow, pageHeader, textLink } from '../styles/ui';

export function ContactPage() {
  const [params] = useSearchParams();
  const orderParam = params.get('order')?.trim().toUpperCase() ?? '';
  const orderId = ORDER_ID_PATTERN.test(orderParam) ? orderParam : '';

  useEffect(() => {
    document.title = 'Help & Contact | PerennialHaven';
  }, []);

  return (
    <>
      <section className={pageHeader.root}>
        <div className={container}>
          <h1 className={pageHeader.title}>Help &amp; Contact</h1>
          <p className={pageHeader.lead}>Answers to common questions, and a way to message the studio.</p>
        </div>
      </section>

      <section className="py-section-md" aria-labelledby="help-topics-heading">
        <div className={`${container} grid gap-[clamp(2.5rem,5vw,4rem)] md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]`}>
          <div className="flex min-w-0 flex-col gap-5">
            <h2 id="help-topics-heading" className="text-h2 text-forest">
              Common Questions
            </h2>
            <HelpTopics />
          </div>

          <aside className="flex flex-col items-start gap-[0.9rem] rounded-md bg-sage-soft p-[clamp(1.5rem,3vw,2.25rem)] md:self-start" aria-labelledby="reach-us-heading">
            <h2 id="reach-us-heading" className="text-h3 text-forest">
              Other Ways to Reach Us
            </h2>
            <p className="leading-[1.7] text-ink">Prefer to chat? Our links page lists every way to reach the studio.</p>
            <a href={CONTACT_LINK.href} target="_blank" rel="noopener noreferrer" className={button.primary}>
              {CONTACT_LINK.label}
              <span aria-hidden="true">↗</span>
              <span className="sr-only">(opens in a new tab)</span>
            </a>
            <Link to="/about" className={textLink}>
              Studio locations
            </Link>
          </aside>
        </div>
      </section>

      <RevealSection>
        <section className="border-t border-rule bg-sage-soft py-section-md" aria-labelledby="contact-form-heading">
          <div className={containerNarrow}>
            <h2 id="contact-form-heading" className="text-h2 text-forest">
              Send Us a Message
            </h2>
            <p className="mt-2 mb-7 max-w-[52ch] text-brown">
              Questions about an order, a custom request, or anything else. We’ll reply by email or WhatsApp.
            </p>
            <ContactForm key={orderId} initialOrderId={orderId} />
          </div>
        </section>
      </RevealSection>
    </>
  );
}
