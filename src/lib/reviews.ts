// Review rules shared by the browser and the review functions, so both check a review the same way.
import { cleanLine, cleanText, containsLink } from './feedback';

export const REVIEW_NAME_MAX_LENGTH = 60;
export const REVIEW_MESSAGE_MAX_LENGTH = 600;
/** Reviews per page on the reviews page; "Show more" loads the next page. */
export const REVIEW_PAGE_SIZE = 10;
export const MIN_RATING = 1;
export const MAX_RATING = 5;

export interface Review {
  id: string;
  name: string;
  /** Whole stars, 1–5. */
  rating: number;
  message: string;
  /** ISO 8601 time the review was posted. */
  createdAt: string;
}

/** What the review form sends. */
export interface ReviewRequest {
  rating: number;
  name: string;
  message: string;
}

export type ReviewField = keyof ReviewRequest;
export type ReviewErrors = Partial<Record<ReviewField, string>>;

/** Fields in the order they appear on the review form. */
export const REVIEW_FIELDS: readonly ReviewField[] = ['rating', 'name', 'message'];

export type ReviewValidation = { ok: true; review: ReviewRequest } | { ok: false; errors: ReviewErrors };

/** Check a review as typed in the form or as received by the server, and tidy its text. */
export function validateReview(input: unknown): ReviewValidation {
  const raw = (input !== null && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const errors: ReviewErrors = {};

  const rating = Number(raw.rating);
  if (!Number.isInteger(rating) || rating < MIN_RATING || rating > MAX_RATING) {
    errors.rating = 'Choose a rating from 1 to 5 stars.';
  }

  const name = cleanLine(raw.name);
  if (!name) {
    errors.name = 'Enter your name.';
  } else if (name.length > REVIEW_NAME_MAX_LENGTH) {
    errors.name = `Use ${REVIEW_NAME_MAX_LENGTH} characters or fewer.`;
  } else if (containsLink(name)) {
    errors.name = 'Leave links out of your name.';
  }

  const message = cleanText(raw.message);
  if (!message) {
    errors.message = 'Tell us how your flowers were.';
  } else if (message.length > REVIEW_MESSAGE_MAX_LENGTH) {
    errors.message = `Use ${REVIEW_MESSAGE_MAX_LENGTH} characters or fewer.`;
  } else if (containsLink(message)) {
    errors.message = 'Leave links out of your review.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, review: { rating, name, message } };
}

export interface ReviewSummary {
  count: number;
  /** Mean rating to one decimal place; null without reviews. */
  average: number | null;
  /** How many reviews gave each rating, 5 stars first. */
  breakdown: { rating: number; count: number }[];
}

export function summarizeReviews(reviews: readonly Pick<Review, 'rating'>[]): ReviewSummary {
  const breakdown = Array.from({ length: MAX_RATING }, (_, index) => {
    const rating = MAX_RATING - index;
    return { rating, count: reviews.filter((review) => review.rating === rating).length };
  });
  const total = reviews.reduce((sum, review) => sum + review.rating, 0);
  return {
    count: reviews.length,
    average: reviews.length > 0 ? Math.round((total / reviews.length) * 10) / 10 : null,
    breakdown,
  };
}

/** One page of the public reviews, newest first. */
export interface ReviewsPage {
  reviews: Review[];
  summary: ReviewSummary;
  /** Offset of the next page; null on the last page. */
  nextOffset: number | null;
}

export interface SubmitReviewResponse {
  review: Review;
}

/** "4.5" → "4.5 out of 5 stars", for screen readers and the summary. */
export function ratingLabel(rating: number): string {
  return `${rating} out of ${MAX_RATING} stars`;
}
