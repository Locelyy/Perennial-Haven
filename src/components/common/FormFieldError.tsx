import { field } from '../../styles/ui';

export interface FormFieldErrorProps {
  /** Referenced by the control's aria-describedby. */
  id: string;
  message?: string;
}

/** What to fix in a form field, shown under it; renders nothing without a message. */
export function FormFieldError({ id, message }: FormFieldErrorProps) {
  if (!message) {
    return null;
  }
  return (
    <p id={id} className={field.error}>
      <svg viewBox="0 0 16 16" className="mt-[0.2rem] size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <circle cx="8" cy="8" r="6.75" />
        <path d="M8 4.5v4.25M8 11.1v.4" strokeLinecap="round" />
      </svg>
      {message}
    </p>
  );
}

/** aria-invalid and aria-describedby for a control, from its hint and error ids (falsy ids are left out). */
export function describeControl(
  invalid: boolean,
  ...ids: (string | false | undefined)[]
): { 'aria-invalid'?: true; 'aria-describedby'?: string } {
  const describedBy = ids.filter(Boolean).join(' ');
  return {
    'aria-invalid': invalid ? true : undefined,
    'aria-describedby': describedBy || undefined,
  };
}
