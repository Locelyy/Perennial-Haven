// What reviews, contact messages and the studio admin page share, in the browser and in netlify/functions.
import type { ContactMessage } from './contact';
import type { Review } from './reviews';

/**
 * Endpoints of the feedback functions. Each function also declares its path as a literal in its
 * `config` export (Netlify reads it from the source); e2e/feedback-api.spec.ts checks they agree.
 */
export const FEEDBACK_API = {
  reviews: '/api/reviews',
  submitReview: '/api/reviews/submit',
  contact: '/api/contact',
  admin: '/api/studio-admin',
} as const;

/**
 * Hidden form field that people never see or fill in. Bots that fill every field do, and the
 * server then answers as if it worked without keeping anything.
 */
export const HONEYPOT_FIELD = 'website';

/** Whether a received form filled in the honeypot field, which only bots do. */
export function filledHoneypot(input: unknown): boolean {
  const value = input !== null && typeof input === 'object' ? (input as Record<string, unknown>)[HONEYPOT_FIELD] : undefined;
  return typeof value === 'string' && value.trim() !== '';
}

export interface FeedbackErrorResponse {
  error: string;
  /** Field name → what to fix, for form fields the server refused. */
  fields?: Record<string, string>;
}

export type AdminEntryType = 'review' | 'message';

/** Everything the studio admin page shows, newest first. */
export interface AdminInbox {
  reviews: Review[];
  messages: ContactMessage[];
}

/** Text from a form: trimmed, without control characters, at most one blank line in a row. */
export function cleanText(value: unknown): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** A name or other one-line value: trimmed, inner whitespace collapsed to single spaces. */
export function cleanLine(value: unknown): string {
  return typeof value === 'string' ? value.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim() : '';
}

/** Whether text contains a web link. Public reviews can't, which stops most spam. */
export function containsLink(text: string): boolean {
  return /(?:https?:\/\/|www\.)\S/i.test(text);
}

/** 2026-12-23T03:00:00.000Z → "23 December 2026", by the studio's calendar (Surabaya). */
export function formatFeedbackDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}
