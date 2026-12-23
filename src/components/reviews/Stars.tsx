import { MAX_RATING, ratingLabel } from '../../lib/reviews';

const STAR_PATH =
  'M10 1.75l2.45 5.1 5.55.75-4.05 3.88 1 5.52L10 14.33 5.05 17l1-5.52L2 7.6l5.55-.75L10 1.75z';

const SIZES = {
  sm: 'size-4',
  md: 'size-5',
  lg: 'size-7',
} as const;

export type StarSize = keyof typeof SIZES;

/** One star, filled from the left by `fill` (0–1). */
export function StarIcon({ fill, size = 'sm' }: { fill: number; size?: StarSize }) {
  const sizeClass = SIZES[size];
  return (
    <span className={`relative inline-block shrink-0 ${sizeClass}`} aria-hidden="true">
      <svg viewBox="0 0 20 20" className={`absolute inset-0 ${sizeClass}`} fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
        <path d={STAR_PATH} />
      </svg>
      {fill > 0 ? (
        <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${Math.min(fill, 1) * 100}%` }}>
          <svg viewBox="0 0 20 20" className={`max-w-none ${sizeClass}`} fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
            <path d={STAR_PATH} />
          </svg>
        </span>
      ) : null}
    </span>
  );
}

export interface StarsProps {
  /** 0–5; fractions fill part of a star. */
  rating: number;
  size?: StarSize;
}

/** A rating as five stars, read out as "4 out of 5 stars". */
export function Stars({ rating, size = 'sm' }: StarsProps) {
  return (
    <span role="img" aria-label={ratingLabel(rating)} className="inline-flex items-center gap-[0.15em] text-forest">
      {Array.from({ length: MAX_RATING }, (_, index) => (
        <StarIcon key={index} fill={Math.max(0, rating - index)} size={size} />
      ))}
    </span>
  );
}
