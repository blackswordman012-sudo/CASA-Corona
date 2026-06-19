import { Star } from 'lucide-react';
import { cn } from '../../lib/utils';

interface StarRatingProps {
  rating: number;
  size?: number;
  className?: string;
  showValue?: boolean;
}

export default function StarRating({ rating, size = 14, className, showValue }: StarRatingProps) {
  return (
    <div className={cn('flex items-center gap-1', className)}>
      {[1,2,3,4,5].map(i => (
        <Star
          key={i}
          size={size}
          className={i <= rating ? 'text-amber-400 fill-amber-400' : i - 0.5 <= rating ? 'text-amber-400 fill-amber-200' : 'text-gray-300'}
        />
      ))}
      {showValue && <span className="text-sm font-medium text-gray-700 ml-1">{rating.toFixed(1)}</span>}
    </div>
  );
}
