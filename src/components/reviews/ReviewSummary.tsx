import { ratingLabel, type ReviewSummary as Summary } from '../../lib/reviews';
import { StarIcon, Stars } from './Stars';

const ratingFormat = new Intl.NumberFormat('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function reviewCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'review' : 'reviews'}`;
}

/** Average rating and how many reviews gave each rating. */
export function ReviewSummary({ summary }: { summary: Summary }) {
  const { average, count, breakdown } = summary;
  if (average === null) {
    return null;
  }
  return (
    <div className="flex w-full max-w-[22rem] flex-col gap-5">
      <div className="flex items-center gap-4">
        <p className="font-display text-[clamp(3rem,6vw,4rem)] leading-none font-medium text-forest tabular-nums" aria-hidden="true">
          {ratingFormat.format(average)}
        </p>
        <div className="flex flex-col gap-1">
          <span aria-hidden="true">
            <Stars rating={average} size="md" />
          </span>
          <p className="text-sm text-brown">
            <span className="sr-only">Average {ratingLabel(average)}, from </span>
            {reviewCountLabel(count)}
          </p>
        </div>
      </div>

      <ul className="flex flex-col gap-1.5" aria-label="Reviews by rating">
        {breakdown.map((row) => (
          <li key={row.rating} className="grid grid-cols-[2.25rem_1fr_2rem] items-center gap-3 text-sm text-ink">
            <span className="sr-only">
              {row.rating} {row.rating === 1 ? 'star' : 'stars'}: {reviewCountLabel(row.count)}
            </span>
            <span className="inline-flex items-center gap-1 text-forest tabular-nums" aria-hidden="true">
              {row.rating}
              <StarIcon fill={1} />
            </span>
            <span className="h-2 overflow-hidden rounded-sm bg-sage" aria-hidden="true">
              <span className="block h-full bg-forest" style={{ width: `${count ? (row.count / count) * 100 : 0}%` }} />
            </span>
            <span className="text-right text-brown tabular-nums" aria-hidden="true">
              {row.count}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
