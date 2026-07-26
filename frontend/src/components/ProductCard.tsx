import { Star, StarHalf } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import BuyNowModal from './BuyNowModal';
import './ProductCard.css';

interface ProductCardProps {
  _id: string;
  productName: string;
  productImages: { url: string; isPrimary: boolean }[];
  averageRatings?: number;
  ratingCount?: number;
  price?: number;
  originalPrice?: number;
  discountPercentage?: number;
}

const ProductCard = ({ 
  _id, 
  productName, 
  productImages, 
  averageRatings = 0,
  price,
  originalPrice,
  discountPercentage
}: ProductCardProps) => {

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'cart'|'buy'|'both'>('both');

  const primaryImg = productImages?.find(img => img.isPrimary)?.url || 
                     productImages?.[0]?.url || 
                     'https://placehold.co/300x400';

  const renderStars = () => {
    const stars = [];
    const fullStars = Math.floor(averageRatings);
    const hasHalfStar = averageRatings % 1 >= 0.5;
    
    for (let i = 0; i < fullStars; i++) {
      stars.push(<Star key={`full-${i}`} size={16} fill="currentColor" />);
    }
    if (hasHalfStar) {
      stars.push(<StarHalf key="half" size={16} fill="currentColor" />);
    }
    return stars;
  };

  return (
    <div className="product-card" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Link to={`/shop/${_id}`} style={{ textDecoration: 'none', color: 'inherit', flex: 1 }}>
        <div className="product-image-wrapper">
          {discountPercentage !== undefined && discountPercentage > 0 && <span className="discount-badge badge">-{discountPercentage}%</span>}
          <img src={primaryImg} alt={productName} className="product-image" />
        </div>
        <div className="product-info">
          <h3 className="product-name">{productName}</h3>
          <div className="product-rating flex items-center gap-sm">
            <div className="stars">
              {renderStars()}
            </div>
            <span className="rating-text">{averageRatings.toFixed(1)}/5</span>
          </div>
          <div className="product-pricing flex items-center gap-sm">
            <span className="price">{price !== undefined ? `$${price.toFixed(2)}` : '---'}</span>
            {originalPrice && <span className="original-price">${originalPrice.toFixed(2)}</span>}
          </div>
        </div>
      </Link>
      
      <div className="product-card-actions" style={{ display: 'flex', gap: '8px', padding: '0 16px 16px 16px' }}>
        <button 
          className="btn btn-outline" 
          style={{ flex: 1, padding: '8px 0', fontSize: '0.875rem' }}
          onClick={(e) => { e.preventDefault(); setModalMode('cart'); setIsModalOpen(true); }}
        >
          Add to Cart
        </button>
        <button 
          className="btn btn-primary" 
          style={{ flex: 1, padding: '8px 0', fontSize: '0.875rem' }}
          onClick={(e) => { e.preventDefault(); setModalMode('buy'); setIsModalOpen(true); }}
        >
          Buy Now
        </button>
      </div>
      
      {isModalOpen && (
        <BuyNowModal 
          productId={_id} 
          isOpen={isModalOpen} 
          onClose={() => setIsModalOpen(false)} 
          mode={modalMode}
        />
      )}
    </div>
  );
};

export default ProductCard;
