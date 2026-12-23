// GET    /api/studio-admin                              every review and message, for the admin page
// DELETE /api/studio-admin?type=review|message&id=…     delete one review or message
// Both need the STUDIO_ADMIN_PASSWORD (see server/admin.ts).
import { checkAdmin } from '../../server/admin';
import { json } from '../../server/http';
import { readList, updateList, type ListName } from '../../server/store';
import type { ContactMessage } from '../../src/lib/contact';
import type { AdminEntryType, AdminInbox, FeedbackErrorResponse } from '../../src/lib/feedback';
import type { Review } from '../../src/lib/reviews';

export const config = {
  path: '/api/studio-admin',
};

const LISTS: Record<AdminEntryType, ListName> = { review: 'reviews', message: 'messages' };
/** Ids the feedback functions create, e.g. R-MJ5Z3K1A-1X9QF2. */
const ENTRY_ID_PATTERN = /^[A-Z]-[A-Z0-9]{1,20}-[A-Z0-9]{1,20}$/;

const fail = (error: string, status: number, headers?: Record<string, string>) =>
  json({ error } satisfies FeedbackErrorResponse, status, headers);

export default async function studioAdmin(request: Request): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'DELETE') {
    return fail('Use GET or DELETE.', 405, { Allow: 'GET, DELETE' });
  }

  const access = await checkAdmin(request);
  if (access === 'not_configured') {
    console.error('studio-admin: STUDIO_ADMIN_PASSWORD is not set, or is shorter than 12 characters');
    return fail(
      'Admin access isn’t set up yet. Set STUDIO_ADMIN_PASSWORD (at least 12 characters) in Netlify’s environment variables, then redeploy.',
      503,
    );
  }
  if (access === 'denied') {
    return fail('That password isn’t right.', 401, { 'WWW-Authenticate': 'Bearer' });
  }

  try {
    if (request.method === 'GET') {
      const [reviews, messages] = await Promise.all([readList<Review>('reviews'), readList<ContactMessage>('messages')]);
      return json({ reviews, messages } satisfies AdminInbox);
    }

    const params = new URL(request.url).searchParams;
    const type = params.get('type') as AdminEntryType | null;
    const id = params.get('id') ?? '';
    const list = type && Object.hasOwn(LISTS, type) ? LISTS[type] : null;
    if (!list) {
      return fail('Say whether to delete a review or a message.', 400);
    }
    const deleted =
      ENTRY_ID_PATTERN.test(id) &&
      (await updateList<{ id: string }>(list, (items) =>
        items.some((item) => item.id === id) ? items.filter((item) => item.id !== id) : null,
      ));
    if (!deleted) {
      return fail(`That ${type} was already deleted.`, 404);
    }
    return json({ deleted: id });
  } catch (error) {
    console.error('studio-admin: storage request failed', error);
    return fail('Reviews and messages can’t be reached right now. Please try again in a moment.', 503);
  }
}
