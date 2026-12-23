// POST /api/contact
// Keeps a help desk message for the studio, who read and answer it from the admin page (/studio).
import { createId, json, readJsonBody } from '../../server/http';
import { updateList } from '../../server/store';
import { validateContact, type ContactMessage } from '../../src/lib/contact';
import { filledHoneypot, type FeedbackErrorResponse } from '../../src/lib/feedback';

export const config = {
  path: '/api/contact',
  // Netlify answers 429 once one visitor sends more than 5 messages in 3 minutes.
  rateLimit: { windowLimit: 5, windowSize: 180, aggregateBy: ['ip', 'domain'] },
};

const fail = (error: FeedbackErrorResponse, status: number, headers?: Record<string, string>) => json(error, status, headers);

export default async function contact(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return fail({ error: 'Use POST to send a message.' }, 405, { Allow: 'POST' });
  }

  const input = await readJsonBody(request);
  if (input === undefined) {
    return fail({ error: 'The message couldn’t be read. Please try again.' }, 400);
  }

  const result = validateContact(input);
  if (!result.ok) {
    return fail({ error: 'Some details need attention.', fields: result.errors }, 400);
  }

  const message: ContactMessage = { id: createId('M'), ...result.message, createdAt: new Date().toISOString() };
  if (filledHoneypot(input)) {
    // A bot: answer as if it worked and keep nothing.
    return json({ id: message.id }, 201);
  }

  try {
    await updateList<ContactMessage>('messages', (messages) => [message, ...messages]);
  } catch (error) {
    console.error('contact: saving the message failed', error);
    return fail(
      { error: 'Your message couldn’t be sent right now. Please try again in a moment, or reach us through our links page.' },
      503,
    );
  }
  return json({ id: message.id }, 201);
}
