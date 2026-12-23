import { useEffect, useRef, useState } from 'react';
import { button } from '../../styles/ui';

export interface DeleteControlProps {
  /** What gets deleted, as in "review by Ayu". */
  what: string;
  /** Deletes it; rejects to keep the confirmation open. */
  onDelete: () => Promise<void>;
}

/** Delete button that asks once more before deleting. */
export function DeleteControl({ what, onDelete }: DeleteControlProps) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const confirmRef = useRef<HTMLButtonElement | null>(null);
  const deleteRef = useRef<HTMLButtonElement | null>(null);
  const returnFocus = useRef(false);

  useEffect(() => {
    if (confirming) {
      confirmRef.current?.focus();
    } else if (returnFocus.current) {
      deleteRef.current?.focus();
      returnFocus.current = false;
    }
  }, [confirming]);

  if (!confirming) {
    return (
      <button ref={deleteRef} type="button" className={`${button.ghost} self-start`} onClick={() => setConfirming(true)} aria-label={`Delete ${what}`}>
        Delete
      </button>
    );
  }

  async function confirm() {
    setBusy(true);
    try {
      await onDelete();
    } catch {
      setBusy(false);
    }
  }

  return (
    <div role="group" aria-label={`Delete ${what}?`} className="flex flex-wrap items-center gap-3 self-stretch rounded-md border border-rule bg-sage-soft px-4 py-3">
      <p className="mr-auto text-sm font-medium text-ink">Delete this for good? It can’t be undone.</p>
      <button ref={confirmRef} type="button" className={button.primary} onClick={confirm} disabled={busy}>
        {busy ? 'Deleting…' : 'Yes, delete'}
      </button>
      <button
        type="button"
        className={button.ghost}
        disabled={busy}
        onClick={() => {
          returnFocus.current = true;
          setConfirming(false);
        }}
      >
        Keep
      </button>
    </div>
  );
}
