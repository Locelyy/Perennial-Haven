import { HONEYPOT_FIELD } from '../../lib/feedback';

export interface HoneypotFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
}

/**
 * A form field hidden from people, on screen and from screen readers. Bots that fill in every field
 * fill this one too, and the server then keeps nothing (see HONEYPOT_FIELD).
 */
export function HoneypotField({ id, value, onChange }: HoneypotFieldProps) {
  return (
    <div className="sr-only" aria-hidden="true">
      <label htmlFor={id}>Leave this field empty</label>
      <input
        id={id}
        name={HONEYPOT_FIELD}
        type="text"
        tabIndex={-1}
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
