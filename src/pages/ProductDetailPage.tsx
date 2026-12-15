import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CATEGORY_LABELS,
  getProductBySlug,
  getProductsByCategory,
  type ProductImage,
} from '../data/products';
import { RevealSection } from '../components/common/RevealSection';
import { ProductCard } from '../components/catalogue/ProductCard';
import { ModelViewer } from '../components/viewer/ModelViewer';
import { MediaPlaceholder } from '../components/common/MediaPlaceholder';
import { OrderNowLink } from '../components/common/OrderNowLink';
import { button, container, containerNarrow, pageHeader, textLink } from '../styles/ui';

type ProductMedia = { kind: 'model' } | ({ kind: 'photo' } & ProductImage);

const cubeIcon = (
  <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
    <path d="M4 7.5l8 4.5 8-4.5M12 12v9" />
  </svg>
);

export function ProductDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const product = getProductBySlug(slug);
  // Keyed by slug so a selection made on one product does not carry over to the next.
  const [mediaSelection, setMediaSelection] = useState({ slug, index: 0 });
  const activeMediaIndex = mediaSelection.slug === slug ? mediaSelection.index : 0;

  useEffect(() => {
    document.title = product
      ? `${product.name} | PerennialHaven`
      : 'Arrangement Not Found | PerennialHaven';
  }, [product]);

  if (!product) {
    return (
      <section className="pt-[calc(var(--spacing-nav)+clamp(3rem,6vw,5rem))] pb-section-lg">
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

  const media: ProductMedia[] = [
    ...(product.modelSrc ? [{ kind: 'model' as const }] : []),
    ...product.images.map((image) => ({ kind: 'photo' as const, ...image })),
  ];
  const activeMedia = media[activeMediaIndex] ?? media[0];

  const relatedProducts = getProductsByCategory(product.category).filter(
    (item) => item.id !== product.id,
  );

  return (
    <>
      <section className="pt-[calc(var(--spacing-nav)+clamp(1.75rem,3.5vw,2.75rem))] pb-section-lg">
        <div className={container}>
          <nav
            className="mb-[clamp(1.25rem,2.5vw,2rem)] flex items-center gap-[0.65rem]"
            aria-label="Breadcrumb"
          >
            <Link to="/collections" className={textLink}>
              Collections
            </Link>
            <span className="text-brown" aria-hidden="true">
              /
            </span>
            <Link
              to={`/collections?category=${product.category}`}
              className={textLink}
            >
              {CATEGORY_LABELS[product.category]}
            </Link>
          </nav>

          <div className="grid grid-cols-[1fr] items-start gap-[clamp(2rem,4vw,4rem)] min-[56rem]:grid-cols-2">
            <div className="min-w-0">
              {product.modelSrc ? (
                // The viewer stays mounted under the photo so switching back skips reloading the GLB.
                <div className="relative">
                  <ModelViewer
                    modelSrc={product.modelSrc}
                    productName={product.name}
                    variant="showcase"
                  />
                  {activeMedia.kind === 'photo' ? (
                    <div className="absolute inset-0 z-20 overflow-hidden rounded-md border border-rule bg-sage-soft">
                      <img
                        src={activeMedia.src}
                        alt={activeMedia.alt}
                        className={`h-full w-full ${
                          activeMedia.fit === 'contain'
                            ? 'object-contain p-[clamp(1rem,3vw,2rem)] drop-shadow-[0_10px_18px_rgba(37,40,32,0.12)]'
                            : 'object-cover'
                        }`}
                      />
                    </div>
                  ) : null}
                </div>
              ) : activeMedia.kind === 'photo' ? (
                <MediaPlaceholder
                  imageSrc={activeMedia.src}
                  imageAlt={activeMedia.alt}
                  imageFit={activeMedia.fit}
                  aspectRatio="4 / 5"
                  tone="soft"
                  priority
                />
              ) : null}

              {media.length > 1 ? (
                <div
                  className="mt-3 flex snap-x gap-3 overflow-x-auto pb-1 [scrollbar-width:thin]"
                  role="group"
                  aria-label={`${product.name} views`}
                >
                  {media.map((item, index) => {
                    const isActive = item === activeMedia;
                    return (
                      <button
                        key={item.kind === 'model' ? 'model' : item.src}
                        type="button"
                        onClick={() => setMediaSelection({ slug, index })}
                        aria-pressed={isActive}
                        aria-label={item.kind === 'model' ? 'Show 3D view' : `Show photo: ${item.alt}`}
                        className={`grid size-[4.5rem] shrink-0 snap-start place-items-center overflow-hidden rounded-md border bg-sage-soft transition-[border-color,box-shadow] ${
                          isActive
                            ? 'border-ink shadow-[inset_0_0_0_1px_var(--color-ink)]'
                            : 'border-rule hover:border-forest'
                        }`}
                      >
                        {item.kind === 'model' ? (
                          <span className="flex flex-col items-center gap-0.5 text-forest">
                            {cubeIcon}
                            <span className="text-xs font-medium">3D</span>
                          </span>
                        ) : (
                          <img
                            src={item.src}
                            alt=""
                            className={`h-full w-full ${item.fit === 'contain' ? 'object-contain p-1.5' : 'object-cover'}`}
                            loading="lazy"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>

            <div className="flex min-w-0 flex-col gap-4">
              <p className="text-sm font-medium text-brown">{CATEGORY_LABELS[product.category]}</p>
              <h1 className="text-h1 text-forest">{product.name}</h1>
              <p className="text-[length:clamp(1.125rem,1.8vw,1.375rem)] font-medium text-forest tabular-nums">
                {product.priceLabel}
              </p>
              <p className="text-body leading-[1.65] text-ink">{product.description}</p>

              <dl className="mt-2 border-t border-rule">
                <div className="flex justify-between gap-4 border-b border-rule py-[0.8rem] text-sm">
                  <dt className="text-brown">Collection</dt>
                  <dd className="text-right font-medium text-ink">
                    {CATEGORY_LABELS[product.category]}
                  </dd>
                </div>
                {product.size ? (
                  <div className="flex justify-between gap-4 border-b border-rule py-[0.8rem] text-sm">
                    <dt className="text-brown">Size</dt>
                    <dd className="text-right font-medium text-ink">{product.size}</dd>
                  </div>
                ) : null}
              </dl>

              {product.modelSrc ? (
                <p className="text-sm text-brown">
                  Drag to rotate, scroll or pinch to zoom, and right-drag to pan the 3D model.
                </p>
              ) : null}
              <div className="mt-3 flex flex-wrap gap-3">
                <OrderNowLink product={product} />
                <Link to="/collections" className={button.outline}>
                  Back to Collections
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {relatedProducts.length > 0 ? (
        <RevealSection>
          <section className="border-t border-rule py-section-md" aria-labelledby="related-heading">
            <div className={container}>
              <h2 id="related-heading" className="mb-[clamp(1.5rem,3vw,2.25rem)] text-h2">
                More in {CATEGORY_LABELS[product.category]}
              </h2>
              <div className="grid grid-cols-[1fr] gap-x-[clamp(1.25rem,2.5vw,2rem)] gap-y-[clamp(1.75rem,3vw,2.25rem)] sm:grid-cols-2 min-[62rem]:grid-cols-3">
                {relatedProducts.slice(0, 3).map((item) => (
                  <ProductCard key={item.id} product={item} />
                ))}
              </div>
            </div>
          </section>
        </RevealSection>
      ) : null}
    </>
  );
}
