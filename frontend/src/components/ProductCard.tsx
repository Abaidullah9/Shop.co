import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import type { ProductImage } from '@shared/types';
import StarRating from './StarRating';
import './ProductCard.css';

interface ProductCardProps {
  _id: string;
  productName: string;
  productImages: ProductImage[];
  averageRatings?: number;
  ratingCount?: number;
  price?: number;
  originalPrice?: number;
  discountPercentage?: number;
}

const FALLBACK_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='500' viewBox='0 0 400 500'%3E%3Crect width='400' height='500' fill='%23f6f6f7'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%239ca3af' font-family='sans-serif' font-size='16' font-weight='600'%3ESHOP.CO%3C/text%3E%3C/svg%3E";

const ProductCard = ({
  _id,
  productName,
  productImages,
  averageRatings = 0,
  ratingCount,
  price,
  originalPrice,
  discountPercentage,
}: ProductCardProps) => {
  const primaryImg =
    productImages?.find((img) => img.isPrimary)?.url ||
    productImages?.[0]?.url ||
    FALLBACK_IMAGE;

  return (
    <article className="product-card">
      <Link to={`/shop/${_id}`} className="product-card-link">
        <div className="product-image-wrapper">
          {discountPercentage !== undefined && discountPercentage > 0 && (
            <span className="discount-badge tabular-nums">-{discountPercentage}%</span>
          )}
          <img
            src={primaryImg}
            alt={productName}
            className="product-image"
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src = FALLBACK_IMAGE;
            }}
          />
          <span className="product-card-quick-cue" aria-hidden="true">
            View Details <ArrowUpRight size={14} />
          </span>
        </div>

        <div className="product-info">
          <h3 className="product-name">{productName}</h3>

          <div className="product-rating">
            <div className="stars">
              <StarRating rating={averageRatings} size={14} />
            </div>
            <span className="rating-text tabular-nums">
              {averageRatings.toFixed(1)}
              {typeof ratingCount === 'number' && ratingCount > 0 ? ` (${ratingCount})` : ''}
            </span>
          </div>

          <div className="product-pricing tabular-nums">
            <span className="price">
              {price !== undefined && price !== null ? `$${price.toFixed(2)}` : 'Price varies'}
            </span>
            {originalPrice !== undefined && originalPrice > 0 && (
              <span className="original-price">${originalPrice.toFixed(2)}</span>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
};

export default ProductCard;
