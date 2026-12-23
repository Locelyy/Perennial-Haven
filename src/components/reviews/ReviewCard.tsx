import type { ReactNode } from 'react';
import { formatFeedbackDate } from '../../lib/feedback';
import type { Review } from '../../lib/reviews';
import { Stars } from './Stars';

export interface ReviewCardProps {
  review: Review;
  /** Heading level of the reviewer's name, to fit the page outline. */
  headingLevel?: 'h2' | 'h3';
  /** Shown under the review, such as the admin page's delete controls. */
  children?: ReactNode;
  className?: string;
}

export function ReviewCard({ review, headingLevel: Heading = 'h3', children, className = '' }: ReviewCardProps) {
  return (
    <article id={`review-${review.id}`} className={`flex min-w-0 flex-col gap-2.5 ${className}`.trim()}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <Heading className="font-display text-[1.375rem] leading-[1.2] font-medium break-words text-forest">{review.name}</Heading>
        <time dateTime={review.createdAt} className="text-sm text-brown">
          {formatFeedbackDate(review.createdAt)}
        </time>
      </div>
      <Stars rating={review.rating} />
      <p className="leading-[1.7] break-words whitespace-pre-line text-ink">{review.message}</p>
      {children}
    </article>
  );
}
