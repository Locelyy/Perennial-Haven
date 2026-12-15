import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORY_LIST } from '../data/products';
import { CONTACT_LINK, STUDIO_LOCATIONS, STUDIO_TAGLINE } from '../data/studio';
import { RevealSection } from '../components/common/RevealSection';
import { button, container } from '../styles/ui';

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-forest" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" strokeLinejoin="round" />
      <circle cx="12" cy="10" r="2.25" />
    </svg>
  );
}

export function AboutPage() {
  useEffect(() => {
    document.title = 'About | PerennialHaven';
  }, []);

  return (
    <>
      <section className="border-b border-rule pt-[calc(var(--spacing-nav)+clamp(2.5rem,5vw,4.25rem))] pb-[clamp(2.5rem,5vw,3.5rem)]">
        <div className={`${container} flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:gap-10`}>
          <img
            src="/logo.png"
            alt=""
            width={128}
            height={128}
            className="size-[clamp(6rem,12vw,8rem)] shrink-0 rounded-full drop-shadow-[0_10px_18px_rgba(37,40,32,0.12)]"
          />
          <div>
            <p className="text-sm font-medium tracking-[0.16em] text-brown uppercase">{STUDIO_TAGLINE}</p>
            <h1 className="mt-2 text-h1 text-forest">About PerennialHaven</h1>
            <p className="mt-[0.9rem] max-w-[52ch] text-lead leading-[1.55] text-brown">
              Fresh flower bouquets, single stems and gifts. Browse the collection here, then order
              online or reach us.
            </p>
          </div>
        </div>
      </section>

      <RevealSection>
        <section className="py-section-md" aria-label="Where to find PerennialHaven">
          <div className={`${container} grid gap-[clamp(2.5rem,5vw,4rem)] md:grid-cols-2`}>
            <div className="flex flex-col gap-[0.9rem]">
              <h2 className="text-h2 text-forest">Find Us</h2>
              <ul className="mt-1 border-t border-rule">
                {STUDIO_LOCATIONS.map((location) => (
                  <li key={location.name} className="flex items-start gap-3 border-b border-rule py-4">
                    <PinIcon />
                    <div className="flex flex-col gap-0.5">
                      <span className="font-display text-h3 leading-[1.2] text-forest">{location.name}</span>
                      {location.note ? <span className="text-sm text-brown">{location.note}</span> : null}
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-[0.9rem] rounded-md bg-sage-soft p-[clamp(1.5rem,3vw,2.25rem)] md:self-start">
              <h2 className="text-h2 text-forest">Reach Us</h2>
              <p className="leading-[1.7] text-ink">
                Custom requests and questions go through our links page. Fixed-price arrangements can
                also be ordered and paid for online from the collection.
              </p>
              <div className="mt-2">
                <a href={CONTACT_LINK.href} target="_blank" rel="noopener noreferrer" className={button.primary}>
                  {CONTACT_LINK.label}
                  <span aria-hidden="true">↗</span>
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </RevealSection>

      <RevealSection>
        <section className="border-t border-rule py-section-md" aria-label="PerennialHaven collections">
          <div className={`${container} flex flex-col gap-[0.9rem]`}>
            <h2 className="text-h2 text-forest">What We Make</h2>
            <dl className="mt-1 border-t border-rule">
              {CATEGORY_LIST.map((category) => (
                <div
                  key={category.id}
                  className="grid grid-cols-[1fr] gap-x-6 gap-y-[0.35rem] border-b border-rule py-4 sm:grid-cols-[12rem_1fr] sm:items-baseline"
                >
                  <dt className="font-display text-h3 text-forest">{category.label}</dt>
                  <dd className="text-sm leading-[1.6] text-ink">{category.summary}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link to="/collections" className={button.primary}>
                Explore Collection
              </Link>
              <Link to="/3d" className={button.outline}>
                Explore in 3D
              </Link>
            </div>
          </div>
        </section>
      </RevealSection>
    </>
  );
}
