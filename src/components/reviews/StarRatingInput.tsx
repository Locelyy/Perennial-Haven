import { useState } from 'react';
import { MAX_RATING } from '../../lib/reviews';
import { field } from '../../styles/ui';
import { StarIcon } from './Stars';

export interface StarRatingInputProps {
  /** id of the first star, so the form can move focus to the group. */
  id: string;
  name: string;
  /** 0 until a rating is chosen. */
  value: number;
  onChange: (rating: number) => void;
  /** aria-invalid / aria-describedby for each star. */
  describe?: { 'aria-invalid'?: true; 'aria-describedby'?: string };
}

const WORDS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

/** 1–5 stars as a radio group: arrow keys move between stars, and every star has a spoken name. */
export function StarRatingInput({ id, name, value, onChange, describe }: StarRatingInputProps) {
  const [hovered, setHovered] = useState(0);
  const shown = hovered || value;

  return (
    <fieldset className="min-w-0">
      <legend className={`${field.label} mb-1.5`}>Your rating</legend>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <div className="-ml-2 flex text-forest" onPointerLeave={() => setHovered(0)}>
          {Array.from({ length: MAX_RATING }, (_, index) => {
            const rating = index + 1;
            return (
              <label
                key={rating}
                className="relative inline-flex size-11 items-center justify-center rounded-sm transition-[background-color] hover:bg-sage-soft has-focus-visible:outline-2 has-focus-visible:outline-offset-[-2px] has-focus-visible:outline-forest"
                onPointerEnter={() => setHovered(rating)}
              >
                <input
                  id={rating === 1 ? id : undefined}
                  type="radio"
                  name={name}
                  value={rating}
                  checked={value === rating}
                  onChange={() => onChange(rating)}
                  // Invisible but covering the whole star, so a tap, click or voice command lands on the radio itself.
                  className="absolute inset-0 m-0 size-full cursor-pointer scroll-mt-[calc(var(--spacing-nav)+3rem)] appearance-none opacity-0"
                  {...describe}
                />
                <span className="sr-only">
                  {rating} {rating === 1 ? 'star' : 'stars'}
                </span>
                <span className="pointer-events-none inline-flex">
                  <StarIcon fill={rating <= shown ? 1 : 0} size="lg" />
                </span>
              </label>
            );
          })}
        </div>
        <span className="text-sm text-brown" aria-hidden="true">
          {shown ? WORDS[shown] : 'Choose 1 to 5 stars'}
        </span>
      </div>
    </fieldset>
  );
}
