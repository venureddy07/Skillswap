import React from 'react';
import { Star } from 'lucide-react';
import { cn } from '../../utils/cn';

interface StarRatingProps {
  value: number;
  onChange?: (rating: number) => void;
  size?: 'sm' | 'md' | 'lg';
  readOnly?: boolean;
}

const sizeMap = {
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-7 w-7',
};

export const StarRating: React.FC<StarRatingProps> = ({
  value,
  onChange,
  size = 'sm',
  readOnly = true,
}) => {
  const iconClass = sizeMap[size];

  return (
    <div
      className="inline-flex items-center gap-1"
      role={readOnly ? undefined : 'radiogroup'}
      aria-label={readOnly ? `Rated ${value} out of 5 stars` : 'Select star rating'}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(value);
        if (readOnly || !onChange) {
          return (
            <Star
              key={star}
              className={cn(
                iconClass,
                filled ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
              )}
            />
          );
        }

        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
            onClick={() => onChange(star)}
            className="rounded-lg p-1 transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <Star
              className={cn(
                iconClass,
                star <= value
                  ? 'fill-amber-400 text-amber-400'
                  : 'text-slate-300 hover:text-amber-300'
              )}
            />
          </button>
        );
      })}
    </div>
  );
};
