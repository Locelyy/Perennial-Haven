import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { AdminInbox } from '../../lib/feedback';
import { FeedbackError, fetchInbox } from '../../lib/feedbackApi';
import { button, field, notice } from '../../styles/ui';
import { FormFieldError, describeControl } from '../common/FormFieldError';

export interface AdminSignInProps {
  onSignedIn: (password: string, inbox: AdminInbox) => void;
  /** Why the admin was signed out, such as a password change. */
  reason?: string | null;
}

export function AdminSignIn({ onSignedIn, reason }: AdminSignInProps) {
  const [password, setPassword] = useState('');
  const [checking, setChecking] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [focusTick, setFocusTick] = useState(0);
  const input = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    input.current?.focus();
  }, [focusTick]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (checking) {
      return;
    }
    if (!password) {
      setFieldError('Enter the admin password.');
      setFocusTick((tick) => tick + 1);
      return;
    }
    setChecking(true);
    setFieldError(null);
    setFailure(null);
    try {
      const inbox = await fetchInbox(password);
      onSignedIn(password, inbox);
    } catch (error) {
      if (error instanceof FeedbackError && error.status === 401) {
        setFieldError(error.message);
      } else {
        setFailure(error instanceof Error ? error.message : 'Signing in didn’t work. Please try again.');
      }
      setChecking(false);
      setFocusTick((tick) => tick + 1);
    }
  }

  return (
    <form className="flex max-w-[26rem] flex-col gap-5" onSubmit={handleSubmit} noValidate aria-busy={checking}>
      {reason ? <p className={notice}>{reason}</p> : null}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="admin-password" className={field.label}>
          Admin password
        </label>
        <input
          ref={input}
          id="admin-password"
          type="password"
          autoComplete="current-password"
          value={password}
          disabled={checking}
          onChange={(event) => {
            setPassword(event.target.value);
            setFieldError(null);
          }}
          className={field.control}
          {...describeControl(Boolean(fieldError), fieldError ? 'admin-password-error' : undefined)}
        />
        <FormFieldError id="admin-password-error" message={fieldError ?? undefined} />
      </div>
      {failure ? (
        <p role="alert" className={notice}>
          {failure}
        </p>
      ) : null}
      <button type="submit" className={`${button.primary} self-start`} disabled={checking}>
        {checking ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
}
