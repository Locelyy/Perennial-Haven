import { useEffect, useState } from 'react';
import { AdminInboxView } from '../components/admin/AdminInboxView';
import { AdminSignIn } from '../components/admin/AdminSignIn';
import type { AdminInbox } from '../lib/feedback';
import { containerNarrow, pageHeader } from '../styles/ui';

/**
 * The studio's admin page at /studio (not linked from the site): read and delete reviews and
 * contact messages. The password lives only in this page's memory, so leaving or reloading signs out.
 */
export function StudioAdminPage() {
  const [session, setSession] = useState<{ password: string; inbox: AdminInbox } | null>(null);
  const [signOutReason, setSignOutReason] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Studio Admin | PerennialHaven';
    // Keep the admin page out of search results.
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow';
    document.head.appendChild(robots);
    return () => robots.remove();
  }, []);

  return (
    <section className="pt-[calc(var(--spacing-nav)+clamp(2.5rem,5vw,4.25rem))] pb-section-lg">
      <div className={containerNarrow}>
        <h1 className={pageHeader.title}>Studio Admin</h1>
        <p className={`${pageHeader.lead} mb-[clamp(1.75rem,3.5vw,2.5rem)]`}>
          {session
            ? 'Answer messages, and delete reviews or messages that shouldn’t stay.'
            : 'For the PerennialHaven team: sign in to manage reviews and messages.'}
        </p>
        {session ? (
          <AdminInboxView
            password={session.password}
            inbox={session.inbox}
            onInboxChange={(inbox) => setSession((current) => (current ? { ...current, inbox } : current))}
            onSignOut={(reason) => {
              setSession(null);
              setSignOutReason(reason ?? null);
            }}
          />
        ) : (
          <AdminSignIn
            reason={signOutReason}
            onSignedIn={(password, inbox) => {
              setSignOutReason(null);
              setSession({ password, inbox });
            }}
          />
        )}
      </div>
    </section>
  );
}
