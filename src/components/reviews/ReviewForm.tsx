import { useEffect, useState, type FormEvent } from 'react';
import { FeedbackError, submitReview } from '../../lib/feedbackApi';
import {
  REVIEW_FIELDS,
  REVIEW_MESSAGE_MAX_LENGTH,
  REVIEW_NAME_MAX_LENGTH,
  validateReview,
  type Review,
  type ReviewErrors,
  type ReviewField,
} from '../../lib/reviews';
import { button, field, notice } from '../../styles/ui';
import { FormFieldError, describeControl } from '../common/FormFieldError';
import { HoneypotField } from '../common/HoneypotField';
import { StarRatingInput } from './StarRatingInput';

interface FormValues {
  rating: number;
  name: string;
  message: string;
}

const EMPTY_FORM: FormValues = { rating: 0, name: '', message: '' };

const fieldId = (name: ReviewField) => `review-${name}`;
const errorId = (name: ReviewField) => `review-${name}-error`;

export interface ReviewFormProps {
  /** Called once the review is published. */
  onPublished: (review: Review) => void;
}

export function ReviewForm({ onPublished }: ReviewFormProps) {
  const [values, setValues] = useState<FormValues>(EMPTY_FORM);
  const [honeypot, setHoneypot] = useState('');
  const [errors, setErrors] = useState<ReviewErrors>({});
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  // Field to focus after the next render: the fieldset is disabled while sending, and a disabled field can't take focus.
  const [focusRequest, setFocusRequest] = useState<{ field: ReviewField } | null>(null);

  useEffect(() => {
    if (focusRequest) {
      document.getElementById(fieldId(focusRequest.field))?.focus();
    }
  }, [focusRequest]);

  function update<K extends ReviewField>(name: K, value: FormValues[K]) {
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => {
      const next = { ...previous };
      delete next[name];
      return next;
    });
    if (result?.tone === 'success') {
      setResult(null);
    }
  }

  function showErrors(found: ReviewErrors) {
    setErrors(found);
    const first = REVIEW_FIELDS.find((name) => found[name]);
    if (first) {
      setFocusRequest({ field: first });
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) {
      return;
    }
    const checked = validateReview(values);
    if (!checked.ok) {
      setResult(null);
      showErrors(checked.errors);
      return;
    }

    setErrors({});
    setResult(null);
    setSending(true);
    try {
      const review = await submitReview(checked.review, honeypot);
      setValues(EMPTY_FORM);
      setResult({ tone: 'success', text: `Thank you, ${review.name}! Your review is now on this page.` });
      onPublished(review);
    } catch (error) {
      if (error instanceof FeedbackError && error.fields) {
        showErrors(error.fields as ReviewErrors);
      }
      setResult({
        tone: 'error',
        text: error instanceof Error ? error.message : 'Your review couldn’t be sent. Please try again in a moment.',
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="relative" onSubmit={handleSubmit} noValidate aria-busy={sending} aria-labelledby="write-review-heading">
      <fieldset disabled={sending} className="flex min-w-0 flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <StarRatingInput
            id={fieldId('rating')}
            name="rating"
            value={values.rating}
            onChange={(rating) => update('rating', rating)}
            describe={describeControl(Boolean(errors.rating), errors.rating && errorId('rating'))}
          />
          <FormFieldError id={errorId('rating')} message={errors.rating} />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={fieldId('name')} className={field.label}>
            Your name
          </label>
          <p id="review-name-hint" className={field.hint}>
            Shown with your review. A first name is fine.
          </p>
          <input
            id={fieldId('name')}
            type="text"
            autoComplete="given-name"
            maxLength={REVIEW_NAME_MAX_LENGTH}
            value={values.name}
            onChange={(event) => update('name', event.target.value)}
            className={`${field.control} sm:max-w-[22rem]`}
            {...describeControl(Boolean(errors.name), 'review-name-hint', errors.name && errorId('name'))}
          />
          <FormFieldError id={errorId('name')} message={errors.name} />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={fieldId('message')} className={field.label}>
            Your review
          </label>
          <p id="review-message-hint" className={field.hint}>
            Which arrangement did you get, and how was it? Links aren’t allowed.
          </p>
          <textarea
            id={fieldId('message')}
            rows={5}
            maxLength={REVIEW_MESSAGE_MAX_LENGTH}
            value={values.message}
            onChange={(event) => update('message', event.target.value)}
            className={`${field.control} resize-y`}
            {...describeControl(Boolean(errors.message), 'review-message-hint', errors.message && errorId('message'))}
          />
          <p className="text-right text-sm text-brown tabular-nums" aria-hidden="true">
            {values.message.length}/{REVIEW_MESSAGE_MAX_LENGTH}
          </p>
          <FormFieldError id={errorId('message')} message={errors.message} />
        </div>

        <HoneypotField id="review-website" value={honeypot} onChange={setHoneypot} />
      </fieldset>

      <div className="mt-2 flex flex-col gap-4">
        {/* Kept mounted so screen readers announce the result when it appears. */}
        <div role="status" className="empty:hidden">
          {result?.tone === 'success' ? <p className={notice}>{result.text}</p> : null}
        </div>
        {result?.tone === 'error' ? (
          <p role="alert" className={notice}>
            {result.text}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <button type="submit" className={button.primary} disabled={sending}>
            {sending ? 'Publishing…' : 'Publish review'}
          </button>
          <p className={field.hint}>Reviews appear straight away.</p>
        </div>
      </div>
    </form>
  );
}
