import { Star, StarHalf } from 'lucide-react';

interface StarRatingProps {
  rating?: number;
  size?: number;
}

const StarRating = ({ rating = 0, size = 16 }: StarRatingProps) => {
  const safeRating = Math.max(0, Math.min(5, Number(rating) || 0));
  const fullStars = Math.floor(safeRating);
  const hasHalfStar = safeRating % 1 >= 0.5;
  const emptyStars = Math.max(0, 5 - fullStars - (hasHalfStar ? 1 : 0));

  return (
    <span
      className="inline-flex items-center"
      style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}
      aria-label={`Rated ${safeRating.toFixed(1)} out of 5 stars`}
    >
      {Array.from({ length: fullStars }).map((_, i) => (
        <Star key={`full-${i}`} size={size} fill="#FFC633" color="#FFC633" aria-hidden="true" />
      ))}
      {hasHalfStar && <StarHalf key="half" size={size} fill="#FFC633" color="#FFC633" aria-hidden="true" />}
      {Array.from({ length: emptyStars }).map((_, i) => (
        <Star key={`empty-${i}`} size={size} color="#D1D5DB" aria-hidden="true" />
      ))}
    </span>
  );
};

export default StarRating;
