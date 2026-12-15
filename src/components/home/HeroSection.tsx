import { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { HERO_MEDIA } from '../../data/products';
import { button, container } from '../../styles/ui';

const HeroFlowerCanvas = lazy(() =>
  import('./HeroFlowerCanvas').then((module) => ({ default: module.HeroFlowerCanvas })),
);

export function HeroSection() {
  return (
    <section className="relative flex min-h-[88svh] w-full items-end overflow-hidden border-b border-rule bg-sage lg:min-h-[92svh]" aria-label="PerennialHaven showcase">
      <Suspense fallback={null}>
        <HeroFlowerCanvas modelSrc={HERO_MEDIA.modelSrc} />
      </Suspense>

      <div className="pointer-events-none absolute inset-0 z-2 bg-[radial-gradient(ellipse_70%_58%_at_14%_92%,rgba(229,220,216,0.88)_0%,rgba(229,220,216,0.45)_55%,rgba(229,220,216,0)_100%)]" aria-hidden="true" />

      <div className={`${container} pointer-events-none relative z-3 pt-[calc(var(--spacing-nav)+4rem)] pb-[clamp(2.75rem,7vw,5.5rem)]`}>
        <div className="max-w-[34rem]">
          <h1 className="text-hero leading-[1.04] font-medium tracking-[-0.015em] text-forest">PerennialHaven</h1>
          <p className="mt-[0.9rem] text-lead leading-[1.45] text-ink">A little beauty in every bloom.</p>
          <div className="pointer-events-auto mt-7">
            <Link to="/collections" className={button.primary}>
              Explore Collection
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
