import { StarIcon } from './icons';

interface StarRatingProps {
  value: number | null;
  onChange: (value: number | null) => void;
}

/** 1–5 stars; tapping the current rating clears it. */
export function StarRating({ value, onChange }: StarRatingProps) {
  return (
    <div className="stars" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          onClick={() => onChange(value === n ? null : n)}
        >
          <StarIcon filled={value !== null && n <= value} />
        </button>
      ))}
    </div>
  );
}
