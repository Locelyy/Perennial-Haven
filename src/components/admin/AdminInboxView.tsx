import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { replyLink, topicLabel, type ContactMessage } from '../../lib/contact';
import { formatFeedbackDate, type AdminEntryType, type AdminInbox } from '../../lib/feedback';
import { FeedbackError, deleteEntry, fetchInbox } from '../../lib/feedbackApi';
import { button, notice } from '../../styles/ui';
import { ReviewCard } from '../reviews/ReviewCard';
import { DeleteControl } from './DeleteControl';

type Tab = 'messages' | 'reviews';
type ReviewOrder = 'newest' | 'lowest';

const TABS: { id: Tab; label: string }[] = [
  { id: 'messages', label: 'Messages' },
  { id: 'reviews', label: 'Reviews' },
];

const ORDERS: { id: ReviewOrder; label: string }[] = [
  { id: 'newest', label: 'Newest first' },
  { id: 'lowest', label: 'Lowest rating first' },
];

const toggleClass = (active: boolean) =>
  `inline-flex min-h-11 items-center rounded-sm border px-[1.1rem] py-2 text-sm transition-[background-color,border-color,color] ${
    active
      ? 'border-forest bg-forest font-medium text-ivory'
      : 'border-control-border bg-transparent text-ink hover:border-forest hover:bg-sage hover:text-forest'
  }`;

export interface AdminInboxViewProps {
  password: string;
  inbox: AdminInbox;
  onInboxChange: (inbox: AdminInbox) => void;
  /** Sign out; `reason` explains why when it wasn't the admin's choice. */
  onSignOut: (reason?: string) => void;
}

export function AdminInboxView({ password, inbox, onInboxChange, onSignOut }: AdminInboxViewProps) {
  const [tab, setTab] = useState<Tab>('messages');
  const [order, setOrder] = useState<ReviewOrder>('newest');
  const [status, setStatus] = useState('');
  const [failure, setFailure] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ messages: null, reviews: null });
  const panelRefs = useRef<Record<Tab, HTMLDivElement | null>>({ messages: null, reviews: null });

  const counts: Record<Tab, number> = { messages: inbox.messages.length, reviews: inbox.reviews.length };
  const reviews =
    order === 'lowest'
      ? [...inbox.reviews].sort((a, b) => a.rating - b.rating || b.createdAt.localeCompare(a.createdAt))
      : inbox.reviews;

  function handleFailure(error: unknown, fallback: string) {
    if (error instanceof FeedbackError && error.status === 401) {
      onSignOut('The admin password has changed. Sign in again with the new one.');
      return;
    }
    setFailure(error instanceof Error ? error.message : fallback);
  }

  async function refresh() {
    setRefreshing(true);
    setFailure(null);
    try {
      onInboxChange(await fetchInbox(password));
      setStatus('Up to date.');
    } catch (error) {
      handleFailure(error, 'Reviews and messages couldn’t be loaded.');
    } finally {
      setRefreshing(false);
    }
  }

  async function remove(type: AdminEntryType, id: string, description: string) {
    setFailure(null);
    try {
      await deleteEntry(password, type, id);
    } catch (error) {
      handleFailure(error, `The ${type} couldn’t be deleted. Please try again.`);
      throw error;
    }
    onInboxChange(
      type === 'review'
        ? { ...inbox, reviews: inbox.reviews.filter((review) => review.id !== id) }
        : { ...inbox, messages: inbox.messages.filter((message) => message.id !== id) },
    );
    setStatus(`Deleted the ${description}.`);
    // The deleted entry held focus; keep it in the list it came from.
    panelRefs.current[type === 'review' ? 'reviews' : 'messages']?.focus();
  }

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const index = TABS.findIndex((item) => item.id === tab);
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    const target = event.key === 'Home' ? 0 : event.key === 'End' ? TABS.length - 1 : step ? (index + step + TABS.length) % TABS.length : null;
    if (target === null) {
      return;
    }
    event.preventDefault();
    setTab(TABS[target].id);
    tabRefs.current[TABS[target].id]?.focus();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className={button.outline} onClick={refresh} disabled={refreshing}>
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>
        <button type="button" className={button.ghost} onClick={() => onSignOut()}>
          Sign out
        </button>
      </div>

      <div role="status" className="sr-only">
        {status}
      </div>
      {failure ? (
        <p role="alert" className={notice}>
          {failure}
        </p>
      ) : null}

      <div>
        <div role="tablist" aria-label="Inbox" className="flex gap-1 border-b border-rule">
          {TABS.map((item) => {
            const selected = tab === item.id;
            return (
              <button
                key={item.id}
                ref={(node) => {
                  tabRefs.current[item.id] = node;
                }}
                type="button"
                role="tab"
                id={`admin-tab-${item.id}`}
                aria-controls={`admin-panel-${item.id}`}
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => setTab(item.id)}
                onKeyDown={onTabKeyDown}
                className={`-mb-px inline-flex min-h-11 items-center gap-1.5 border-b-2 px-4 py-2 text-sm transition-[color,border-color] ${
                  selected ? 'border-forest font-medium text-forest' : 'border-transparent text-ink hover:text-forest'
                }`}
              >
                {item.label}
                <span className="tabular-nums opacity-85">({counts[item.id]})</span>
              </button>
            );
          })}
        </div>

        <div
          ref={(node) => {
            panelRefs.current.messages = node;
          }}
          role="tabpanel"
          id="admin-panel-messages"
          aria-labelledby="admin-tab-messages"
          tabIndex={0}
          hidden={tab !== 'messages'}
          className="outline-offset-4"
        >
          {inbox.messages.length === 0 ? (
            <p className="py-8 text-brown">No messages.</p>
          ) : (
            <ul>
              {inbox.messages.map((message) => (
                <li key={message.id} className="border-b border-rule py-6">
                  <MessageCard message={message}>
                    <DeleteControl
                      what={`message from ${message.name}`}
                      onDelete={() => remove('message', message.id, `message from ${message.name}`)}
                    />
                  </MessageCard>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div
          ref={(node) => {
            panelRefs.current.reviews = node;
          }}
          role="tabpanel"
          id="admin-panel-reviews"
          aria-labelledby="admin-tab-reviews"
          tabIndex={0}
          hidden={tab !== 'reviews'}
          className="outline-offset-4"
        >
          {inbox.reviews.length === 0 ? (
            <p className="py-8 text-brown">No reviews.</p>
          ) : (
            <>
              <div className="flex flex-wrap gap-[0.65rem] pt-5" role="group" aria-label="Order reviews">
                {ORDERS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={toggleClass(order === item.id)}
                    aria-pressed={order === item.id}
                    onClick={() => setOrder(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <ul>
                {reviews.map((review) => (
                  <li key={review.id} className="border-b border-rule py-6">
                    <ReviewCard review={review} headingLevel="h2">
                      <DeleteControl
                        what={`review by ${review.name}`}
                        onDelete={() => remove('review', review.id, `review by ${review.name}`)}
                      />
                    </ReviewCard>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function MessageCard({ message, children }: { message: ContactMessage; children: ReactNode }) {
  const viaEmail = message.replyVia === 'email';
  return (
    <article className="flex min-w-0 flex-col gap-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="font-display text-[1.375rem] leading-[1.2] font-medium break-words text-forest">{message.name}</h2>
        <time dateTime={message.createdAt} className="text-sm text-brown">
          {formatFeedbackDate(message.createdAt)}
        </time>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-brown">About</dt>
        <dd className="text-ink">{topicLabel(message.topic)}</dd>
        <dt className="text-brown">{viaEmail ? 'Email' : 'WhatsApp'}</dt>
        <dd className="break-all text-ink">{message.replyTo}</dd>
        {message.orderId ? (
          <>
            <dt className="text-brown">Order</dt>
            <dd className="text-ink tabular-nums">{message.orderId}</dd>
          </>
        ) : null}
      </dl>
      <p className="leading-[1.7] break-words whitespace-pre-line text-ink">{message.message}</p>
      <div className="flex flex-wrap items-center gap-3">
        <a
          href={replyLink(message)}
          className={button.outline}
          {...(viaEmail ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
        >
          {viaEmail ? 'Reply by email' : 'Reply on WhatsApp'}
          {viaEmail ? null : <span aria-hidden="true">↗</span>}
          <span className="sr-only">
            {' '}
            to {message.name}
            {viaEmail ? '' : ' (opens in a new tab)'}
          </span>
        </a>
        {children}
      </div>
    </article>
  );
}
