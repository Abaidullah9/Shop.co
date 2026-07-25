import { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useParams } from 'react-router-dom';
import { Star, StarHalf, Minus, Plus } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-hot-toast';
import api from '../services/api';
import './ProductDetails.css';

const ProductDetails = () => {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Selections
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState<string>('');
  
  const { addToCart } = useCart();
  const { user } = useAuth();
  const [addingToCart, setAddingToCart] = useState(false);

  // Reviews
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [newReview, setNewReview] = useState({ rating: 5, reviewDetail: '' });

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error("Please log in to write a review.");
      return;
    }
    try {
      await api.post('/reviews', {
        productId: product._id,
        rating: newReview.rating,
        reviewDetail: newReview.reviewDetail
      });
      toast.success('Review submitted successfully!');
      setShowReviewForm(false);
      setNewReview({ rating: 5, reviewDetail: '' });
      // Re-fetch product data to get updated reviews
      const res = await api.get(`/products/${id}`);
      setProduct(res.data.data);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to submit review');
    }
  };

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/products/${id}`);
        const data = res.data.data;
        
        if (!data) {
          throw new Error('Product not found');
        }
        
        setProduct(data);
        
        if (data.productImages && data.productImages.length > 0) {
          const primary = data.productImages.find((img: any) => img.isPrimary) || data.productImages[0];
          setActiveImage(primary.url);
        }
        
        // Auto-select first variant color if available, but NOT size
        if (data.variants && data.variants.length > 0) {
          setSelectedColor(data.variants[0].colorId?._id || '');
        }
      } catch (err: any) {
        console.error("Failed to load product details", err);
        setError(err.response?.data?.message || 'Product not found or unavailable');
      } finally {
        setLoading(false);
      }
    };
    
    if (id) {
      fetchProduct();
    }
  }, [id]);

  useEffect(() => {
    if (selectedColor && product?.productImages) {
      const colorImg = product.productImages.find((img: any) => img.colorId === selectedColor);
      if (colorImg) {
        setActiveImage(colorImg.url);
      }
    }
  }, [selectedColor, product]);

    // Removed auto-selection logic for sizes as per UX feedback

  if (loading) {
    return (
      <div className="container" style={{ padding: '100px 0', textAlign: 'center' }}>
        <div>Loading product...</div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container" style={{ padding: '100px 0', textAlign: 'center' }}>
        <h2>Product Not Found</h2>
        {error && <p>{error}</p>}
        <Link to="/shop" className="btn btn-primary" style={{ marginTop: '20px' }}>
          Continue Shopping
        </Link>
      </div>
    );
  }

  // Extract unique colors from variants
  const availableColors = Array.from(new Set(product.variants?.map((v: any) => v.colorId?._id))).map(id => product.variants.find((v: any) => v.colorId?._id === id)?.colorId).filter(Boolean);
  
  // Extract all available sizes for the product (not just for current color)
  const availableSizes = Array.from(
    new Set(
      product.variants?.map((v: any) => v.sizeId?._id)
    )
  ).map(id => product.variants.find((v: any) => v.sizeId?._id === id)?.sizeId).filter(Boolean);

  // Find the currently selected variant to display correct price and stock
  // NO FALLBACK - If it doesn't exist, it's undefined
  const currentVariant = product.variants?.find((v: any) => 
    v.colorId?._id === selectedColor && v.sizeId?._id === selectedSize
  );

  // Determine price display: if variant is selected, show its price. 
  // Otherwise, if multiple variants exist with different prices, show a range.
  let priceDisplay = '---';
  if (currentVariant) {
    priceDisplay = currentVariant.variantPrice.toString();
  } else if (product.variants?.length > 0) {
    const prices = product.variants.map((v: any) => v.variantPrice);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    priceDisplay = minPrice === maxPrice ? minPrice.toString() : `$${minPrice} - $${maxPrice}`;
  }

  const currentPrice = priceDisplay;
  const stock = currentVariant ? currentVariant.stockQuantity : 0;

  // Selected color name
  const selectedColorName = availableColors.find((c: any) => c._id === selectedColor)?.productColorName || '';

  let buttonText = 'Add to Cart';
  let isButtonDisabled = false;

  if (!selectedColor) {
    buttonText = 'Select Color';
    isButtonDisabled = true;
  } else if (!selectedSize) {
    buttonText = 'Select Size';
    isButtonDisabled = true;
  } else if (!currentVariant) {
    buttonText = 'Unavailable';
    isButtonDisabled = true;
  } else if (stock <= 0) {
    buttonText = 'Out of Stock';
    isButtonDisabled = true;
  } else if (addingToCart) {
    buttonText = 'Adding...';
    isButtonDisabled = true;
  }

  const renderStars = (rating: number) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    for (let i = 0; i < fullStars; i++) stars.push(<Star key={`full-${i}`} size={20} fill="#ffc107" color="#ffc107" />);
    if (hasHalfStar) stars.push(<StarHalf key="half" size={20} fill="#ffc107" color="#ffc107" />);
    return stars;
  };

  const handleAddToCart = async () => {
    if (!currentVariant) return toast.error('Please select a valid Color and Size combination.');
    if (quantity > stock) return toast.error('Not enough stock available for this variant.');
    
    try {
      setAddingToCart(true);
      await addToCart(currentVariant._id, quantity);
      toast.success(`Added ${quantity} to cart!`);
    } catch (err) {
      toast.error('Failed to add to cart');
    } finally {
      setAddingToCart(false);
    }
  };

  return (
    <div className="product-details-page container">
      <Helmet>
        <title>{product.productName} | E-Commerce Platform</title>
        <meta name="description" content={product.productDescription || 'View this amazing product.'} />
      </Helmet>
      <div className="breadcrumb">
        Home &gt; Shop &gt; {product.categoryId?.categoryName || 'Category'} &gt; <b>{product.productName}</b>
      </div>

      <div className="product-main flex gap-xl" style={{ marginTop: '32px' }}>
        <div className="product-gallery flex gap-md">
          <div className="thumbnail-list flex flex-col gap-sm">
            {product.productImages?.map((img: any) => (
              <img 
                key={img._id} 
                src={img.url} 
                alt="thumbnail" 
                className={`thumbnail ${activeImage === img.url ? 'active' : ''}`}
                onClick={() => { setActiveImage(img.url); setSelectedColor(img.colorId || selectedColor); }}
              />
            ))}
          </div>
          <div className="main-image-container">
            <img src={activeImage || 'https://placehold.co/600x800'} alt={product.productName} className="main-image" />
          </div>
        </div>

        <div className="product-info-details flex flex-col gap-md" style={{ paddingLeft: '24px' }}>
          <h1 className="product-title" style={{ fontSize: '3rem', fontWeight: 900, textTransform: 'uppercase', marginBottom: '8px' }}>{product.productName}</h1>
          <div className="flex items-center gap-sm">
            <div className="flex">{renderStars(product.averageRatings)}</div>
            <span className="rating-text">{product.averageRatings?.toFixed(1)}/5</span>
          </div>
          <div className="product-price flex items-center gap-md" style={{ fontSize: '2rem', fontWeight: 700, marginTop: '8px' }}>
            ${currentPrice} 
          </div>
          <p className="product-description" style={{ color: 'var(--color-gray-500)', marginTop: '8px' }}>
            {product.productDescription}
          </p>
          
          <hr className="divider" style={{ margin: '24px 0' }} />

          {availableColors.length > 0 && (
            <div className="selector-group">
              <span className="selector-label" style={{ color: 'var(--color-gray-500)', marginBottom: '16px', display: 'block', fontSize: '1.25rem' }}>
                {selectedColorName || 'Select Color'}
              </span>
              <div className="flex gap-sm">
                {availableColors.map((color: any) => {
                  const hasStock = product.variants?.some((v: any) => v.colorId?._id === color._id && v.stockQuantity > 0);
                  return (
                    <div 
                      key={color._id} 
                      className={`color-circle ${selectedColor === color._id ? 'active' : ''} ${!hasStock ? 'out-of-stock' : ''}`}
                      style={{ 
                        backgroundColor: color.hexCode || 'black', 
                        width: '37px', 
                        height: '37px',
                        opacity: hasStock ? 1 : 0.3,
                        cursor: hasStock ? 'pointer' : 'not-allowed',
                        position: 'relative'
                      }}
                      onClick={() => {
                        if (hasStock) setSelectedColor(color._id);
                      }}
                      title={color.productColorName + (!hasStock ? ' (Out of stock)' : '')}
                    >
                      {selectedColor === color._id && <span className="color-check">✓</span>}
                      {!hasStock && (
                        <div style={{ position: 'absolute', top: '50%', left: '-10%', right: '-10%', height: '2px', backgroundColor: '#ef4444', transform: 'rotate(-45deg)' }}></div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <hr className="divider" style={{ margin: '24px 0' }} />

          {availableSizes.length > 0 && (
            <div className="selector-group">
               <div className="flex justify-between items-center" style={{marginBottom: '16px'}}>
                <span className="selector-label" style={{margin: 0, color: 'var(--color-gray-500)'}}>Choose Size</span>
              </div>
              <div className="flex gap-sm flex-wrap">
                {availableSizes.map((size: any) => {
                  const variantForSize = product.variants?.find((v: any) => v.colorId?._id === selectedColor && v.sizeId?._id === size._id);
                  const isAvailable = variantForSize && variantForSize.stockQuantity > 0;
                  
                  return (
                    <button 
                      key={size._id}
                      style={{ 
                        padding: '12px 24px', borderRadius: '62px', 
                        backgroundColor: selectedSize === size._id ? '#000000' : '#F0EEED', 
                        color: selectedSize === size._id ? '#FFFFFF' : (isAvailable ? '#000000' : '#9ca3af'),
                        border: 'none', 
                        cursor: isAvailable ? 'pointer' : 'not-allowed',
                        fontSize: '1rem',
                        opacity: isAvailable ? 1 : 0.5,
                        textDecoration: isAvailable ? 'none' : 'line-through'
                      }}
                      onClick={() => {
                        if (isAvailable) setSelectedSize(size._id);
                      }}
                      disabled={!isAvailable}
                    >
                      {size.sizeName}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <hr className="divider" style={{ margin: '24px 0' }} />

          <div className="product-actions flex gap-md items-center">
            <div className="quantity-selector flex items-center justify-between" style={{ backgroundColor: '#F0EEED', padding: '16px 24px', borderRadius: '62px', width: '170px' }}>
              <button onClick={() => setQuantity(q => Math.max(1, q - 1))} style={{ fontSize: '1.5rem', fontWeight: 'bold' }}><Minus size={20} /></button>
              <span style={{ fontSize: '1.25rem', fontWeight: 500 }}>{quantity}</span>
              <button onClick={() => setQuantity(q => q + 1)} disabled={quantity >= stock} style={{ fontSize: '1.5rem', fontWeight: 'bold' }}><Plus size={20} /></button>
            </div>
            <button className="btn btn-primary flex-1" style={{ padding: '16px 0', borderRadius: '62px' }} onClick={handleAddToCart} disabled={isButtonDisabled}>
              {buttonText}
            </button>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-around', borderBottom: '1px solid var(--color-gray-200)', marginTop: '80px', marginBottom: '32px' }}>
        <h3 style={{ fontSize: '1.25rem', color: 'var(--color-gray-500)', fontWeight: 500, paddingBottom: '24px', cursor: 'pointer', margin: 0 }}>Product Details</h3>
        <h3 style={{ fontSize: '1.25rem', color: 'var(--color-black)', fontWeight: 500, paddingBottom: '24px', borderBottom: '2px solid black', cursor: 'pointer', margin: 0 }}>Rating & Reviews</h3>
        <h3 style={{ fontSize: '1.25rem', color: 'var(--color-gray-500)', fontWeight: 500, paddingBottom: '24px', cursor: 'pointer', margin: 0 }}>FAQs</h3>
      </div>

      <div className="reviews-section">
        <div className="flex justify-between items-center" style={{ marginBottom: '24px' }}>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>All Reviews <span style={{ color: 'var(--color-gray-500)', fontSize: '1rem', fontWeight: 'normal' }}>(451)</span></h2>
          <div className="flex gap-sm">
             <button className="btn btn-outline" style={{ borderRadius: '62px', backgroundColor: '#F0EEED', border: 'none', padding: '12px 16px' }}>
               <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6 12C7.10457 12 8 11.1046 8 10C8 8.89543 7.10457 8 6 8C4.89543 8 4 8.89543 4 10C4 11.1046 4.89543 12 6 12Z" fill="black"/><path d="M18 16C16.8954 16 16 16.8954 16 18C16 19.1046 16.8954 20 18 20C19.1046 20 20 19.1046 20 18C20 16.8954 19.1046 16 18 16Z" fill="black"/><path d="M12 21V18" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M12 16V3" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M6 8V3" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M6 21V12" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M18 21V20" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M18 16V3" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
             </button>
             <button className="btn btn-outline" style={{ borderRadius: '62px', backgroundColor: '#F0EEED', border: 'none', padding: '12px 24px', fontWeight: 500 }}>Latest ∨</button>
             <button className="btn btn-primary" style={{ borderRadius: '62px', padding: '12px 24px' }} onClick={() => setShowReviewForm(!showReviewForm)}>
               {showReviewForm ? 'Cancel Review' : 'Write a Review'}
             </button>
          </div>
        </div>

        {showReviewForm && (
          <form onSubmit={handleAddReview} style={{ marginBottom: '30px', padding: '20px', border: '1px solid #eee' }}>
            <h4>Add your review</h4>
            <select value={newReview.rating} onChange={e => setNewReview({...newReview, rating: Number(e.target.value)})}>
              {[5,4,3,2,1].map(n => <option key={n} value={n}>{n} Stars</option>)}
            </select>
            <textarea value={newReview.reviewDetail} onChange={e => setNewReview({...newReview, reviewDetail: e.target.value})} placeholder="Write your thoughts..." required />
            <button type="submit">Submit</button>
          </form>
        )}

        <div className="grid grid-cols-2 gap-lg">
          {product.reviews && product.reviews.length > 0 ? (
            product.reviews.map((review: any) => (
              <div key={review._id} className="review-card" style={{ border: '1px solid var(--color-gray-200)', borderRadius: '20px', padding: '32px' }}>
                <div className="flex justify-between items-start" style={{ marginBottom: '16px' }}>
                  <div className="flex gap-xs">{renderStars(review.rating)}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                  <h4 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>{review.userId?.userName || 'Anonymous'}</h4>
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M10 0C4.48 0 0 4.48 0 10C0 15.52 4.48 20 10 20C15.52 20 20 15.52 20 10C20 4.48 15.52 0 10 0ZM8 15L3 10L4.41 8.59L8 12.17L15.59 4.58L17 6L8 15Z" fill="#01AB31"/></svg>
                </div>
                <p style={{ color: 'var(--color-gray-500)', marginBottom: '24px' }}>"{review.reviewDetail}"</p>
                <span style={{ color: 'var(--color-gray-500)', fontWeight: 500 }}>Posted on {new Date(review.createdAt).toLocaleDateString()}</span>
              </div>
            ))
          ) : (
            <p style={{ color: 'var(--color-gray-500)' }}>No reviews yet.</p>
          )}
        </div>
        
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '40px' }}>
          <button className="btn btn-outline" style={{ borderRadius: '62px', padding: '16px 40px', border: '1px solid var(--color-gray-200)' }} onClick={() => {
              import('react-hot-toast').then(({ toast }) => toast('Coming soon: Pagination for reviews'));
          }}>Load More Reviews</button>
        </div>
      </div>
    </div>
  );
};

export default ProductDetails;
