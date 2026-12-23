// Contact (help desk) message rules shared by the browser and the contact function.
import { ORDER_ID_PATTERN } from './checkout';
import { cleanLine, cleanText } from './feedback';

export const CONTACT_NAME_MAX_LENGTH = 80;
export const CONTACT_MESSAGE_MAX_LENGTH = 1000;
const EMAIL_MAX_LENGTH = 254;

export const CONTACT_TOPICS = [
  { id: 'order', label: 'An order I placed' },
  { id: 'custom', label: 'A custom or made-to-order arrangement' },
  { id: 'payment', label: 'Payment or pick-up' },
  { id: 'other', label: 'Something else' },
] as const;

export type ContactTopic = (typeof CONTACT_TOPICS)[number]['id'];

export interface ContactMessage {
  id: string;
  name: string;
  /** Email address or WhatsApp number (separators removed) to answer on. */
  replyTo: string;
  replyVia: 'email' | 'whatsapp';
  topic: ContactTopic;
  /** Order number such as PH-MJ5Z3K1A-1X9QF2, when the message is about an order. */
  orderId?: string;
  message: string;
  /** ISO 8601 time the message was sent. */
  createdAt: string;
}

/** What the contact form sends. */
export interface ContactRequest {
  name: string;
  replyTo: string;
  topic: string;
  orderId: string;
  message: string;
}

export type ContactField = keyof ContactRequest;
export type ContactErrors = Partial<Record<ContactField, string>>;

/** Fields in the order they appear on the contact form. */
export const CONTACT_FIELDS: readonly ContactField[] = ['name', 'replyTo', 'topic', 'orderId', 'message'];

export type ContactDetails = Omit<ContactMessage, 'id' | 'createdAt'>;
export type ContactValidation = { ok: true; message: ContactDetails } | { ok: false; errors: ContactErrors };

/** Check a message as typed in the form or as received by the server, and tidy it. */
export function validateContact(input: unknown): ContactValidation {
  const raw = (input !== null && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const errors: ContactErrors = {};

  const name = cleanLine(raw.name);
  if (!name) {
    errors.name = 'Enter your name.';
  } else if (name.length > CONTACT_NAME_MAX_LENGTH) {
    errors.name = `Use ${CONTACT_NAME_MAX_LENGTH} characters or fewer.`;
  }

  const replyToInput = cleanLine(raw.replyTo);
  let replyTo = '';
  let replyVia: ContactMessage['replyVia'] = 'email';
  if (replyToInput.includes('@')) {
    if (replyToInput.length <= EMAIL_MAX_LENGTH && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyToInput)) {
      replyTo = replyToInput;
    }
  } else {
    const phone = replyToInput.replace(/[\s().-]/g, '');
    if (/^\+?\d{9,15}$/.test(phone)) {
      replyTo = phone;
      replyVia = 'whatsapp';
    }
  }
  if (!replyTo) {
    errors.replyTo = 'Enter an email address or WhatsApp number we can reply to.';
  }

  const topic = CONTACT_TOPICS.find((item) => item.id === raw.topic)?.id;
  if (!topic) {
    errors.topic = 'Choose what your message is about.';
  }

  const orderId = cleanLine(raw.orderId).toUpperCase();
  if (orderId && !ORDER_ID_PATTERN.test(orderId)) {
    errors.orderId = 'Order numbers start with PH-, such as PH-MJ5Z3K1A-1X9QF2.';
  }

  const message = cleanText(raw.message);
  if (!message) {
    errors.message = 'Write your message.';
  } else if (message.length > CONTACT_MESSAGE_MAX_LENGTH) {
    errors.message = `Use ${CONTACT_MESSAGE_MAX_LENGTH} characters or fewer.`;
  }

  if (Object.keys(errors).length > 0 || !topic) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    message: { name, replyTo, replyVia, topic, ...(orderId ? { orderId } : {}), message },
  };
}

export function topicLabel(topic: ContactTopic): string {
  return CONTACT_TOPICS.find((item) => item.id === topic)?.label ?? topic;
}

/** Link that starts a reply: an email draft, or a WhatsApp chat (Indonesian 08… numbers become 628…). */
export function replyLink(message: Pick<ContactMessage, 'replyTo' | 'replyVia'>): string {
  if (message.replyVia === 'email') {
    // Encoded so characters an address may contain, such as ? or &, can't add recipients or fields to the draft.
    const address = encodeURIComponent(message.replyTo).replace('%40', '@');
    return `mailto:${address}?subject=${encodeURIComponent('Your message to PerennialHaven')}`;
  }
  const digits = message.replyTo.replace(/^\+/, '');
  return `https://wa.me/${digits.startsWith('0') ? `62${digits.slice(1)}` : digits}`;
}
