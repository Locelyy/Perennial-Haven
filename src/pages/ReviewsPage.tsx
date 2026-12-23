import { useCallback, useEffect, useRef, useState } from 'react';
import { RevealSection } from '../components/common/RevealSection';
import { ReviewCard } from '../components/reviews/ReviewCard';
import { ReviewForm } from '../components/reviews/ReviewForm';
import { ReviewSummary } from '../components/reviews/ReviewSummary';
import { fetchReviews } from '../lib/feedbackApi';
import type { Review, ReviewsPage as ReviewsPageData } from '../lib/reviews';
import { button, container, containerNarrow, notice, pageHeader, textLink } from '../styles/ui';

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; reviews: Review[]; summary: ReviewsPageData['summary']; nextOffset: number | null };

export function ReviewsPage() {
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);
  // Bumped to load the first page again, such as after "Try again" or a new review.
  const [reloads, setReloads] = useState(0);
  const firstNewReview = useRef<string | null>(null);

  useEffect(() => {
    document.title = 'Reviews | PerennialHaven';
  }, []);

  useEffect(() => {
    let active = true;
    fetchReviews()
      .then((page) => {
        if (active) {
          setState({ status: 'ready', reviews: page.reviews, summary: page.summary, nextOffset: page.nextOffset });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setState({ status: 'error', message: error instanceof Error ? error.message : 'Reviews couldn’t be loaded.' });
        }
      });
    return () => {
      active = false;
    };
  }, [reloads]);

  // After "Show more", move focus to the first review that just appeared.
  useEffect(() => {
    if (firstNewReview.current && state.status === 'ready') {
      document.getElementById(`review-item-${firstNewReview.current}`)?.focus();
      firstNewReview.current = null;
    }
  }, [state]);

  async function showMore() {
    if (state.status !== 'ready' || state.nextOffset === null || loadingMore) {
      return;
    }
    setLoadingMore(true);
    setMoreError(null);
    try {
      const page = await fetchReviews(state.nextOffset);
      const known = new Set(state.reviews.map((review) => review.id));
      const added = page.reviews.filter((review) => !known.has(review.id));
      firstNewReview.current = added[0]?.id ?? null;
      setState({ status: 'ready', reviews: [...state.reviews, ...added], summary: page.summary, nextOffset: page.nextOffset });
    } catch (error) {
      setMoreError(error instanceof Error ? error.message : 'More reviews couldn’t be loaded.');
    } finally {
      setLoadingMore(false);
    }
  }

  const handlePublished = useCallback((review: Review) => {
    // Show it at once, then load the first page again for the updated summary.
    setState((previous) =>
      previous.status === 'ready' ? { ...previous, reviews: [review, ...previous.reviews.filter((item) => item.id !== review.id)] } : previous,
    );
    setReloads((count) => count + 1);
  }, []);

  return (
    <>
      <section className={pageHeader.root}>
        <div className={container}>
          <h1 className={pageHeader.title}>Reviews</h1>
          <p className={pageHeader.lead}>
            What customers say about their PerennialHaven flowers. Ordered from us? Tell us how it went.
          </p>
        </div>
      </section>

      <section className="py-section-md" aria-label="Customer reviews" aria-busy={state.status === 'loading'}>
        <div className={container}>
          {state.status === 'loading' ? <p role="status">Loading reviews…</p> : null}

          {state.status === 'error' ? (
            <div className="flex flex-col items-start gap-4">
              <p role="alert" className={notice}>
                {state.message}
              </p>
              <button
                type="button"
                className={button.outline}
                onClick={() => {
                  setState({ status: 'loading' });
                  setReloads((count) => count + 1);
                }}
              >
                Try again
              </button>
            </div>
          ) : null}

          {state.status === 'ready' && state.reviews.length === 0 ? (
            <div className="flex flex-col items-start gap-3">
              <h2 className="text-h2 text-forest">No Reviews Yet</h2>
              <p className="max-w-[52ch] text-ink">Be the first to tell others about your PerennialHaven flowers.</p>
              <a href="#write-review" className={textLink}>
                Write a review
              </a>
            </div>
          ) : null}

          {state.status === 'ready' && state.reviews.length > 0 ? (
            <div className="grid gap-[clamp(2.5rem,5vw,4rem)] lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
              <aside className="flex flex-col items-start gap-5 lg:sticky lg:top-[calc(var(--spacing-nav)+2rem)] lg:self-start" aria-label="Rating summary">
                <ReviewSummary summary={state.summary} />
                <a href="#write-review" className={button.outline}>
                  Write a review
                </a>
              </aside>

              <div className="flex min-w-0 flex-col">
                <h2 className="sr-only">All reviews</h2>
                <ul className="border-t border-rule">
                  {state.reviews.map((review) => (
                    <li key={review.id} id={`review-item-${review.id}`} tabIndex={-1} className="border-b border-rule py-6 outline-offset-4">
                      <ReviewCard review={review} />
                    </li>
                  ))}
                </ul>
                <div className="mt-6 flex flex-col items-start gap-3">
                  {moreError ? (
                    <p role="alert" className={notice}>
                      {moreError}
                    </p>
                  ) : null}
                  {state.nextOffset !== null ? (
                    <button type="button" className={button.ghost} onClick={showMore} disabled={loadingMore}>
                      {loadingMore ? 'Loading…' : 'Show more reviews'}
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <RevealSection>
        <section id="write-review" className="scroll-mt-nav border-t border-rule bg-sage-soft py-section-md" aria-labelledby="write-review-heading">
          <div className={containerNarrow}>
            <h2 id="write-review-heading" className="text-h2 text-forest">
              Write a Review
            </h2>
            <p className="mt-2 mb-7 max-w-[52ch] text-brown">Share how your bouquet or gift turned out.</p>
            <ReviewForm onPublished={handlePublished} />
          </div>
        </section>
      </RevealSection>
    </>
  );
}
