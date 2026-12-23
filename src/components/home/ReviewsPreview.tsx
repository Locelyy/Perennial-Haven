import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchReviews } from '../../lib/feedbackApi';
import { ratingLabel, type ReviewsPage } from '../../lib/reviews';
import { container, textLink } from '../../styles/ui';
import { ReviewCard } from '../reviews/ReviewCard';
import { reviewCountLabel } from '../reviews/ReviewSummary';
import { Stars } from '../reviews/Stars';

const PREVIEW_COUNT = 3;

/** The latest reviews. Shows nothing until there are reviews, or if they can't be loaded. */
export function ReviewsPreview() {
  const [page, setPage] = useState<ReviewsPage | null>(null);

  useEffect(() => {
    let active = true;
    fetchReviews()
      .then((result) => {
        if (active) {
          setPage(result);
        }
      })
      .catch(() => {
        // The home page reads fine without this section.
      });
    return () => {
      active = false;
    };
  }, []);

  if (!page || page.reviews.length === 0 || page.summary.average === null) {
    return null;
  }

  return (
    <section className="border-b border-rule py-section-lg" aria-labelledby="reviews-preview-heading">
      <div className={container}>
        <div className="mb-[clamp(1.75rem,3.5vw,2.5rem)] flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="flex flex-col gap-2">
            <h2 id="reviews-preview-heading" className="text-h2">
              Reviews
            </h2>
            <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-brown">
              <span aria-hidden="true">
                <Stars rating={page.summary.average} />
              </span>
              <span>
                <span aria-hidden="true">{page.summary.average.toFixed(1)} · </span>
                <span className="sr-only">Average {ratingLabel(page.summary.average)}, from </span>
                {reviewCountLabel(page.summary.count)}
              </span>
            </p>
          </div>
          <Link to="/reviews" className={textLink}>
            Read All Reviews
          </Link>
        </div>

        <ul className="grid gap-[clamp(1.25rem,2.5vw,1.75rem)] md:grid-cols-3">
          {page.reviews.slice(0, PREVIEW_COUNT).map((review) => (
            <li key={review.id} className="flex rounded-md bg-sage-soft p-[clamp(1.25rem,2.5vw,1.75rem)]">
              <ReviewCard review={review} className="[&>p]:line-clamp-6" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
