// GET /api/reviews?offset=0
// Public reviews, newest first, a page at a time, with the rating summary of all of them.
import { json } from '../../server/http';
import { readList } from '../../server/store';
import type { FeedbackErrorResponse } from '../../src/lib/feedback';
import { REVIEW_PAGE_SIZE, summarizeReviews, type Review, type ReviewsPage } from '../../src/lib/reviews';

export const config = {
  path: '/api/reviews',
};

export default async function reviews(request: Request): Promise<Response> {
  if (request.method !== 'GET') {
    return json({ error: 'Use GET to read reviews.' } satisfies FeedbackErrorResponse, 405, { Allow: 'GET' });
  }

  const offsetParam = new URL(request.url).searchParams.get('offset') ?? '0';
  const offset = /^\d{1,6}$/.test(offsetParam) ? Number(offsetParam) : 0;

  try {
    const all = await readList<Review>('reviews');
    const end = offset + REVIEW_PAGE_SIZE;
    const body: ReviewsPage = {
      reviews: all.slice(offset, end),
      summary: summarizeReviews(all),
      nextOffset: end < all.length ? end : null,
    };
    return json(body);
  } catch (error) {
    console.error('reviews: reading reviews failed', error);
    return json({ error: 'Reviews can’t be loaded right now. Please try again later.' } satisfies FeedbackErrorResponse, 503);
  }
}
