import { useEffect, useId, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CATEGORY_LABELS, DEFAULT_BOUQUET_HEIGHT_CM, getProductsWithModels } from '../data/products';
import { ModelViewer } from '../components/viewer/ModelViewer';
import { OrderNowLink } from '../components/common/OrderNowLink';
import { button, container, pageHeader, textLink } from '../styles/ui';
import {
  MANNEQUIN_CREDIT,
  PERSON_HEIGHT_DEFAULT_CM,
  PERSON_HEIGHT_MAX_CM,
  PERSON_HEIGHT_MIN_CM,
} from '../lib/mannequin';

const helpTitle = 'font-body text-sm font-medium text-forest';

export function ViewerPage() {
  const { slug } = useParams<{ slug?: string }>();

  const modeled = getProductsWithModels();
  const selectedProduct = slug ? modeled.find((item) => item.slug === slug) : modeled[0];
  const isInvalidSlug = Boolean(slug) && !selectedProduct;
  const bouquetHeightCm = selectedProduct?.heightCm ?? DEFAULT_BOUQUET_HEIGHT_CM;

  const [showHolder, setShowHolder] = useState(false);
  const [personHeightCm, setPersonHeightCm] = useState(PERSON_HEIGHT_DEFAULT_CM);
  const heightSliderId = useId();

  useEffect(() => {
    document.title = selectedProduct
      ? `3D View: ${selectedProduct.name} | PerennialHaven`
      : '3D Experience | PerennialHaven';
  }, [selectedProduct]);

  return (
    <>
      <section className={pageHeader.root}>
        <div className={container}>
          <h1 className={pageHeader.title}>
            {selectedProduct ? `3D View: ${selectedProduct.name}` : '3D Experience'}
          </h1>
          <p className={pageHeader.lead}>
            Drag to rotate 360 degrees, scroll or pinch to zoom, and pan to inspect every
            PerennialHaven arrangement in 3D.
          </p>
        </div>
      </section>

      <section className="py-section-md" aria-label="Interactive 3D bouquet viewer">
        <div className={container}>
          {isInvalidSlug ? (
            <div
              className="flex flex-col items-start gap-[0.9rem] rounded-md border border-rule bg-white p-8"
              role="status"
            >
              <h2 className="text-h2">Arrangement not found</h2>
              <p className="text-sm text-brown">
                No catalogue item matches this 3D viewer address. Choose an arrangement from the
                catalogue below.
              </p>
              <Link to="/collections" className={button.primary}>
                Back to Collections
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-[1fr] items-start gap-[clamp(1.75rem,3.5vw,3rem)] min-[62rem]:grid-cols-[minmax(0,1.55fr)_minmax(18rem,1fr)]">
              <div className="min-w-0">
                <ModelViewer
                  modelSrc={selectedProduct?.modelSrc}
                  proceduralSlug={selectedProduct?.slug}
                  productName={selectedProduct?.name}
                  showHolder={showHolder}
                  bouquetHeightCm={bouquetHeightCm}
                  personHeightCm={personHeightCm}
                />
                {showHolder ? (
                  <p className="mt-2 text-xs text-brown">
                    Person model:{' '}
                    <a
                      href={MANNEQUIN_CREDIT.url}
                      target="_blank"
                      rel="noreferrer"
                      className="underline underline-offset-2 hover:text-forest"
                    >
                      &ldquo;{MANNEQUIN_CREDIT.title}&rdquo;
                    </a>{' '}
                    by {MANNEQUIN_CREDIT.author}, licensed under{' '}
                    <a
                      href={MANNEQUIN_CREDIT.licenseUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="underline underline-offset-2 hover:text-forest"
                    >
                      {MANNEQUIN_CREDIT.license}
                    </a>
                    .
                  </p>
                ) : null}
              </div>

              <aside className="flex min-w-0 flex-col gap-7" aria-label="Arrangement information">
                {selectedProduct ? (
                  <div className="flex flex-col gap-[0.65rem] border-b border-rule pb-6">
                    <p className="text-sm font-medium text-brown">
                      {CATEGORY_LABELS[selectedProduct.category]}
                    </p>
                    <h2 className="text-h2 text-forest">{selectedProduct.name}</h2>
                    <p className="text-[1.125rem] font-medium text-forest tabular-nums">
                      {selectedProduct.priceLabel}
                    </p>
                    <p className="text-sm leading-[1.6] text-ink">{selectedProduct.description}</p>

                    {selectedProduct.size ? (
                      <p className="text-sm text-brown">Size: {selectedProduct.size}</p>
                    ) : null}

                    <div className="mt-[0.35rem] flex flex-wrap items-center gap-x-5 gap-y-2">
                      <OrderNowLink product={selectedProduct} />
                      <Link
                        to={`/collections/${selectedProduct.slug}`}
                        className={textLink}
                      >
                        View Details
                      </Link>
                      <Link to="/collections" className={textLink}>
                        Explore Collection
                      </Link>
                    </div>
                  </div>
                ) : null}

                <div className="flex flex-col gap-[0.65rem] border-b border-rule pb-6">
                  <h3 className={helpTitle}>Size Preview</h3>
                  <p className="text-sm text-brown">
                    See the arrangement ({bouquetHeightCm} cm tall) held by a person, and change
                    their height to compare.
                  </p>
                  <button
                    type="button"
                    aria-pressed={showHolder}
                    onClick={() => setShowHolder((value) => !value)}
                    className={`${showHolder ? button.primary : button.ghost} self-start`}
                  >
                    {showHolder ? 'Hide Person' : 'Show in Hands'}
                  </button>

                  {showHolder ? (
                    <div className="flex flex-col gap-2 pt-1">
                      <label
                        htmlFor={heightSliderId}
                        className="flex items-baseline justify-between text-sm text-ink"
                      >
                        <span>Person height</span>
                        <span className="font-medium text-forest tabular-nums">
                          {personHeightCm} cm
                        </span>
                      </label>
                      <input
                        id={heightSliderId}
                        type="range"
                        min={PERSON_HEIGHT_MIN_CM}
                        max={PERSON_HEIGHT_MAX_CM}
                        step={1}
                        value={personHeightCm}
                        onChange={(event) => setPersonHeightCm(Number(event.target.value))}
                        className="min-h-11 w-full cursor-pointer accent-forest"
                      />
                      <div className="flex justify-between text-xs text-brown tabular-nums">
                        <span>{PERSON_HEIGHT_MIN_CM} cm</span>
                        <span>{PERSON_HEIGHT_MAX_CM} cm</span>
                      </div>
                    </div>
                  ) : null}
                </div>

                <div>
                  <h3 className={helpTitle}>Browse All 3D Arrangements</h3>
                  <div
                    className="mt-[0.65rem] flex flex-wrap gap-2"
                    role="navigation"
                    aria-label="Switch 3D arrangement"
                  >
                    {modeled.map((item) => {
                      const isCurrent = selectedProduct?.id === item.id;
                      return (
                        <Link
                          key={item.id}
                          to={`/3d/${item.slug}`}
                          aria-current={isCurrent ? 'page' : undefined}
                          className={`inline-flex min-h-11 items-center rounded-sm border px-[0.85rem] py-[0.4rem] text-sm no-underline transition-[background-color,border-color,color] ${
                            isCurrent
                              ? 'border-forest bg-forest font-medium text-ivory hover:bg-forest-hover'
                              : 'border-control-border text-ink hover:border-forest hover:bg-sage hover:text-forest'
                          }`}
                        >
                          {item.name}
                        </Link>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-[0.65rem]">
                  <h3 className={helpTitle}>Viewer Interactions</h3>
                  <ul className="flex list-disc flex-col gap-[0.4rem] pl-[1.15rem] text-sm text-ink">
                    <li>Drag with mouse or one finger to rotate</li>
                    <li>Scroll wheel or pinch to zoom</li>
                    <li>Right-drag or two-finger drag to pan</li>
                    <li>Use Reset View to restore the default framing</li>
                  </ul>
                </div>
              </aside>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
