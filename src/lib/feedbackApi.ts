// Browser side of reviews, contact messages and the studio admin page: talks to the feedback functions.
import type { ContactRequest } from './contact';
import { FEEDBACK_API, HONEYPOT_FIELD, type AdminEntryType, type AdminInbox, type FeedbackErrorResponse } from './feedback';
import type { Review, ReviewRequest, ReviewsPage, SubmitReviewResponse } from './reviews';

export class FeedbackError extends Error {
  /** HTTP status; 0 when the server couldn't be reached. */
  readonly status: number;
  readonly fields?: Record<string, string>;

  constructor(message: string, status: number, fields?: Record<string, string>) {
    super(message);
    this.name = 'FeedbackError';
    this.status = status;
    this.fields = fields;
  }
}

const OFFLINE_MESSAGE = 'We couldn’t reach the server. Check your connection and try again.';
const RATE_LIMITED_MESSAGE = 'That’s a lot of messages at once. Please wait a few minutes, then try again.';

async function request<T>(url: string, init: RequestInit, fallbackError: string, isValid: (data: Record<string, unknown>) => boolean): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new FeedbackError(OFFLINE_MESSAGE, 0);
  }
  let data: Record<string, unknown> | null = null;
  try {
    const parsed: unknown = await response.json();
    data = parsed !== null && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    // Not JSON: Netlify's own error pages, such as its 429 rate-limit page.
  }
  if (response.ok && data && isValid(data)) {
    return data as T;
  }
  if (response.status === 429) {
    throw new FeedbackError(RATE_LIMITED_MESSAGE, 429);
  }
  const failure = data as Partial<FeedbackErrorResponse> | null;
  throw new FeedbackError(
    typeof failure?.error === 'string' ? failure.error : fallbackError,
    response.ok ? 502 : response.status,
    failure?.fields,
  );
}

const postJson = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

/** One page of public reviews, newest first, with the summary of all of them. */
export function fetchReviews(offset = 0): Promise<ReviewsPage> {
  const url = offset > 0 ? `${FEEDBACK_API.reviews}?offset=${offset}` : FEEDBACK_API.reviews;
  return request<ReviewsPage>(url, {}, 'Reviews couldn’t be loaded.', (data) => Array.isArray(data.reviews));
}

/** Publish a review. `honeypot` is the hidden field's value, empty unless a bot filled it in. */
export async function submitReview(review: ReviewRequest, honeypot = ''): Promise<Review> {
  const data = await request<SubmitReviewResponse>(
    FEEDBACK_API.submitReview,
    postJson({ ...review, [HONEYPOT_FIELD]: honeypot }),
    'Your review couldn’t be sent. Please try again in a moment.',
    (body) => body.review !== null && typeof body.review === 'object',
  );
  return data.review;
}

/** Send a help desk message to the studio. */
export async function sendContactMessage(message: ContactRequest, honeypot = ''): Promise<void> {
  await request<{ id: string }>(
    FEEDBACK_API.contact,
    postJson({ ...message, [HONEYPOT_FIELD]: honeypot }),
    'Your message couldn’t be sent. Please try again in a moment.',
    (body) => typeof body.id === 'string',
  );
}

const adminHeaders = (password: string): HeadersInit => ({ Authorization: `Bearer ${encodeURIComponent(password)}` });

/** Every review and message; also how the admin page checks the password. */
export function fetchInbox(password: string): Promise<AdminInbox> {
  return request<AdminInbox>(
    FEEDBACK_API.admin,
    { headers: adminHeaders(password) },
    'Reviews and messages couldn’t be loaded.',
    (data) => Array.isArray(data.reviews) && Array.isArray(data.messages),
  );
}

/** Delete a review or message. Resolves too when it was already gone. */
export async function deleteEntry(password: string, type: AdminEntryType, id: string): Promise<void> {
  const params = new URLSearchParams({ type, id });
  try {
    await request<{ deleted: string }>(
      `${FEEDBACK_API.admin}?${params}`,
      { method: 'DELETE', headers: adminHeaders(password) },
      `The ${type} couldn’t be deleted. Please try again.`,
      (data) => typeof data.deleted === 'string',
    );
  } catch (error) {
    if (error instanceof FeedbackError && error.status === 404) {
      return;
    }
    throw error;
  }
}
