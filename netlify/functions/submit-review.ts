// POST /api/reviews/submit
// Publishes a review straight away. The studio can delete it later from the admin page (/studio).
import { createId, json, readJsonBody } from '../../server/http';
import { updateList } from '../../server/store';
import { filledHoneypot, type FeedbackErrorResponse } from '../../src/lib/feedback';
import { validateReview, type Review, type SubmitReviewResponse } from '../../src/lib/reviews';

export const config = {
  path: '/api/reviews/submit',
  // Netlify answers 429 once one visitor posts more than 5 reviews in 3 minutes.
  rateLimit: { windowLimit: 5, windowSize: 180, aggregateBy: ['ip', 'domain'] },
};

const fail = (error: FeedbackErrorResponse, status: number, headers?: Record<string, string>) => json(error, status, headers);

export default async function submitReview(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return fail({ error: 'Use POST to send a review.' }, 405, { Allow: 'POST' });
  }

  const input = await readJsonBody(request);
  if (input === undefined) {
    return fail({ error: 'The review couldn’t be read. Please try again.' }, 400);
  }

  const result = validateReview(input);
  if (!result.ok) {
    return fail({ error: 'Some details need attention.', fields: result.errors }, 400);
  }

  const review: Review = { id: createId('R'), ...result.review, createdAt: new Date().toISOString() };
  const body: SubmitReviewResponse = { review };
  if (filledHoneypot(input)) {
    // A bot: answer as if it worked, so it has no reason to try again, and keep nothing.
    return json(body, 201);
  }

  try {
    await updateList<Review>('reviews', (reviews) => [review, ...reviews]);
  } catch (error) {
    console.error('submit-review: saving the review failed', error);
    return fail({ error: 'Your review couldn’t be saved right now. Please try again in a moment.' }, 503);
  }
  return json(body, 201);
}
