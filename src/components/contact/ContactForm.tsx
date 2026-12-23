import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  CONTACT_FIELDS,
  CONTACT_MESSAGE_MAX_LENGTH,
  CONTACT_NAME_MAX_LENGTH,
  CONTACT_TOPICS,
  validateContact,
  type ContactErrors,
  type ContactField,
  type ContactRequest,
} from '../../lib/contact';
import { FeedbackError, sendContactMessage } from '../../lib/feedbackApi';
import { button, field, notice } from '../../styles/ui';
import { FormFieldError, describeControl } from '../common/FormFieldError';
import { HoneypotField } from '../common/HoneypotField';

const fieldId = (name: ContactField) => `contact-${name}`;
const errorId = (name: ContactField) => `contact-${name}-error`;
const hintId = (name: ContactField) => `contact-${name}-hint`;

export interface ContactFormProps {
  /** Order number to start with, such as from the order page's link. */
  initialOrderId?: string;
}

const emptyForm = (orderId = ''): ContactRequest => ({
  name: '',
  replyTo: '',
  topic: orderId ? 'order' : '',
  orderId,
  message: '',
});

export function ContactForm({ initialOrderId = '' }: ContactFormProps) {
  const [values, setValues] = useState<ContactRequest>(() => emptyForm(initialOrderId));
  const [honeypot, setHoneypot] = useState('');
  const [errors, setErrors] = useState<ContactErrors>({});
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [sent, setSent] = useState<{ name: string; replyTo: string } | null>(null);
  const [focusRequest, setFocusRequest] = useState<{ field: ContactField } | null>(null);
  const sentHeading = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    if (focusRequest) {
      document.getElementById(fieldId(focusRequest.field))?.focus();
    }
  }, [focusRequest]);

  useEffect(() => {
    if (sent) {
      sentHeading.current?.focus();
    }
  }, [sent]);

  function update(name: ContactField, value: string) {
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => {
      const next = { ...previous };
      delete next[name];
      return next;
    });
  }

  function showErrors(found: ContactErrors) {
    setErrors(found);
    const first = CONTACT_FIELDS.find((name) => found[name]);
    if (first) {
      setFocusRequest({ field: first });
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) {
      return;
    }
    const checked = validateContact(values);
    if (!checked.ok) {
      setFailure(null);
      showErrors(checked.errors);
      return;
    }

    setErrors({});
    setFailure(null);
    setSending(true);
    try {
      await sendContactMessage(values, honeypot);
      setSent({ name: checked.message.name, replyTo: values.replyTo.trim() });
      setValues(emptyForm());
    } catch (error) {
      if (error instanceof FeedbackError && error.fields) {
        showErrors(error.fields as ContactErrors);
      }
      setFailure(error instanceof Error ? error.message : 'Your message couldn’t be sent. Please try again in a moment.');
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-md border border-rule bg-ivory p-[clamp(1.5rem,3vw,2.25rem)]">
        <h3 ref={sentHeading} tabIndex={-1} className="text-h3 text-forest outline-offset-4">
          Message sent
        </h3>
        <p className="leading-[1.7] text-ink">
          Thank you, {sent.name}. We’ll reply to <span className="font-medium break-all">{sent.replyTo}</span>.
        </p>
        <button type="button" className={`${button.outline} mt-2`} onClick={() => setSent(null)}>
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form className="relative" onSubmit={handleSubmit} noValidate aria-busy={sending} aria-labelledby="contact-form-heading">
      <fieldset disabled={sending} className="flex min-w-0 flex-col gap-6">
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={fieldId('name')} className={field.label}>
              Name
            </label>
            <input
              id={fieldId('name')}
              type="text"
              autoComplete="name"
              maxLength={CONTACT_NAME_MAX_LENGTH}
              value={values.name}
              onChange={(event) => update('name', event.target.value)}
              className={field.control}
              {...describeControl(Boolean(errors.name), errors.name && errorId('name'))}
            />
            <FormFieldError id={errorId('name')} message={errors.name} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={fieldId('replyTo')} className={field.label}>
              Email or WhatsApp number
            </label>
            <input
              id={fieldId('replyTo')}
              type="text"
              autoComplete="email"
              value={values.replyTo}
              onChange={(event) => update('replyTo', event.target.value)}
              className={field.control}
              {...describeControl(Boolean(errors.replyTo), hintId('replyTo'), errors.replyTo && errorId('replyTo'))}
            />
            <p id={hintId('replyTo')} className={field.hint}>
              Where we should reply.
            </p>
            <FormFieldError id={errorId('replyTo')} message={errors.replyTo} />
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={fieldId('topic')} className={field.label}>
              What is it about?
            </label>
            <select
              id={fieldId('topic')}
              value={values.topic}
              onChange={(event) => update('topic', event.target.value)}
              className={field.control}
              {...describeControl(Boolean(errors.topic), errors.topic && errorId('topic'))}
            >
              <option value="" disabled>
                Choose a topic
              </option>
              {CONTACT_TOPICS.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {topic.label}
                </option>
              ))}
            </select>
            <FormFieldError id={errorId('topic')} message={errors.topic} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={fieldId('orderId')} className={field.label}>
              Order number <span className="font-normal text-brown">(optional)</span>
            </label>
            <input
              id={fieldId('orderId')}
              type="text"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="PH-…"
              value={values.orderId}
              onChange={(event) => update('orderId', event.target.value)}
              className={field.control}
              {...describeControl(Boolean(errors.orderId), hintId('orderId'), errors.orderId && errorId('orderId'))}
            />
            <p id={hintId('orderId')} className={field.hint}>
              From your order page, if you paid online.
            </p>
            <FormFieldError id={errorId('orderId')} message={errors.orderId} />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={fieldId('message')} className={field.label}>
            Message
          </label>
          <textarea
            id={fieldId('message')}
            rows={6}
            maxLength={CONTACT_MESSAGE_MAX_LENGTH}
            value={values.message}
            onChange={(event) => update('message', event.target.value)}
            className={`${field.control} resize-y`}
            {...describeControl(Boolean(errors.message), errors.message && errorId('message'))}
          />
          <p className="text-right text-sm text-brown tabular-nums" aria-hidden="true">
            {values.message.length}/{CONTACT_MESSAGE_MAX_LENGTH}
          </p>
          <FormFieldError id={errorId('message')} message={errors.message} />
        </div>

        <HoneypotField id="contact-website" value={honeypot} onChange={setHoneypot} />
      </fieldset>

      <div className="mt-2 flex flex-col items-start gap-4">
        {failure ? (
          <p role="alert" className={notice}>
            {failure}
          </p>
        ) : null}
        <button type="submit" className={button.primary} disabled={sending}>
          {sending ? 'Sending…' : 'Send message'}
        </button>
      </div>
    </form>
  );
}
