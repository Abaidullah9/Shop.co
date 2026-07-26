import { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useParams, useNavigate } from 'react-router-dom';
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
  const navigate = useNavigate();
  
  // Selections
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState<string>('');
  
  const { addToCart } = useCart();
  const { user } = useAuth();
  const [addingToCart, setAddingToCart] = useState(false);

  // Tabs & Reviews
  const [activeTab, setActiveTab] = useState<'details'|'reviews'|'faqs'>('details');
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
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
    } catch (_err) {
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
      <div className="breadcrumb flex items-center gap-sm">
        <button className="btn-back hide-desktop" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <Link to="/">Home</Link> &gt; <Link to="/shop">Shop</Link> &gt; {product.categoryId?.categoryName || 'Category'} &gt; <b>{product.productName}</b>
      </div>

      <div className="product-main">
        <div className="product-gallery">
          <div className="thumbnail-list">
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

        <div className="product-info-details">
          <h1 className="product-title">{product.productName}</h1>
          <div className="flex items-center">
            <div className="flex">{renderStars(product.averageRatings)}</div>
            <span className="rating-text">{product.averageRatings?.toFixed(1)}/5</span>
          </div>
          <div className="product-price flex items-center gap-md">
            {typeof currentPrice === 'number' ? `$${currentPrice}` : currentPrice}
            {currentVariant && stock <= 0 && (
              <span style={{ fontSize: '1rem', backgroundColor: 'var(--color-red-bg)', color: 'var(--color-red)', padding: '4px 12px', borderRadius: 'var(--radius-full)', fontWeight: 600 }}>
                Out of Stock
              </span>
            )}
          </div>
          
          <hr className="divider" />

          {availableColors.length > 0 && (
            <div className="selector-group">
              <span className="selector-label">
                {selectedColorName || 'Select Color'}
              </span>
              <div className="flex gap-sm flex-wrap">
                {availableColors.map((color: any) => {
                  const hasStock = product.variants?.some((v: any) => v.colorId?._id === color._id && v.stockQuantity > 0);
                  return (
                    <div 
                      key={color._id} 
                      className={`color-circle ${selectedColor === color._id ? 'active' : ''} ${!hasStock ? 'out-of-stock' : ''}`}
                      style={{ backgroundColor: color.hexCode || 'black' }}
                      onClick={() => {
                        setSelectedColor(color._id);
                      }}
                      title={color.productColorName + (!hasStock ? ' (Out of stock)' : '')}
                    >
                      {selectedColor === color._id && <span className="color-check">✓</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <hr className="divider" />

          {availableSizes.length > 0 && (
            <div className="selector-group">
               <div className="flex justify-between items-center" style={{marginBottom: '16px'}}>
                <span className="selector-label" style={{margin: 0}}>Choose Size</span>
                <button 
                  className="btn btn-outline btn-sm" 
                  onClick={() => setShowSizeGuide(true)}
                  style={{ fontSize: '0.8rem', padding: '4px 12px' }}
                >
                  Size Guide
                </button>
              </div>
              <div className="flex gap-sm flex-wrap">
                {availableSizes.map((size: any) => {
                  const variantForSize = product.variants?.find((v: any) => v.colorId?._id === selectedColor && v.sizeId?._id === size._id);
                  const isAvailable = variantForSize && variantForSize.stockQuantity > 0;
                  
                  return (
                    <button 
                      key={size._id}
                      className={`size-btn ${selectedSize === size._id ? 'active' : ''} ${!isAvailable ? 'disabled' : ''}`}
                      onClick={() => {
                        setSelectedSize(size._id);
                      }}
                    >
                      {size.sizeName}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <hr className="divider" style={{ margin: '24px 0' }} />

          <div className="add-to-cart-container">
            <div className="quantity-selector">
              <button onClick={() => setQuantity(q => Math.max(1, q - 1))}><Minus size={20} /></button>
              <span>{quantity}</span>
              <button onClick={() => setQuantity(q => q + 1)} disabled={quantity >= stock}><Plus size={20} /></button>
            </div>
            <button className="add-cart-btn" onClick={handleAddToCart} disabled={isButtonDisabled}>
              {buttonText}
            </button>
          </div>
        </div>
      </div>

      <div className="tabs-container">
        <button className={`tab-btn ${activeTab === 'details' ? 'active' : ''}`} onClick={() => setActiveTab('details')}>Product Details</button>
        <button className={`tab-btn ${activeTab === 'reviews' ? 'active' : ''}`} onClick={() => setActiveTab('reviews')}>Rating & Reviews</button>
        <button className={`tab-btn ${activeTab === 'faqs' ? 'active' : ''}`} onClick={() => setActiveTab('faqs')}>FAQs</button>
      </div>

      <div className="tab-content-section" style={{ minHeight: '300px' }}>
        {activeTab === 'details' && (
          <div className="product-details-content fade-in">
            <h2 style={{ marginBottom: '16px', fontSize: '1.5rem', fontWeight: 700 }}>About this Product</h2>
            <p className="product-description" style={{ fontSize: '1.1rem' }}>
              {product.productDescription}
            </p>
          </div>
        )}

        {activeTab === 'reviews' && (
          <div className="reviews-section fade-in" style={{ marginTop: 0 }}>
        <div className="flex justify-between items-center flex-wrap gap-md" style={{ marginBottom: '24px' }}>
          <h2 className="flex items-center gap-sm">All Reviews <span className="rating-text">({product.reviews?.length || 0})</span></h2>
          <div className="flex gap-sm flex-wrap">
             <button className="btn btn-outline" style={{ borderRadius: '62px', padding: '12px 16px' }}>
               <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6 12C7.10457 12 8 11.1046 8 10C8 8.89543 7.10457 8 6 8C4.89543 8 4 8.89543 4 10C4 11.1046 4.89543 12 6 12Z" fill="black"/><path d="M18 16C16.8954 16 16 16.8954 16 18C16 19.1046 16.8954 20 18 20C19.1046 20 20 19.1046 20 18C20 16.8954 19.1046 16 18 16Z" fill="black"/><path d="M12 21V18" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M12 16V3" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M6 8V3" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M6 21V12" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M18 21V20" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M18 16V3" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
             </button>
             <button className="btn btn-outline" style={{ borderRadius: '62px', padding: '12px 24px', fontWeight: 500 }}>Latest ∨</button>
             <button className="btn btn-primary" style={{ borderRadius: '62px', padding: '12px 24px' }} onClick={() => setShowReviewForm(!showReviewForm)}>
               {showReviewForm ? 'Cancel Review' : 'Write a Review'}
             </button>
          </div>
        </div>

        {showReviewForm && (
          <form onSubmit={handleAddReview} className="review-form">
            <h4 style={{ marginBottom: '16px', fontSize: '1.25rem', fontWeight: 700 }}>Write Your Review</h4>
            <div className="input-group">
              <label className="label">Rating</label>
              <select
                className="input"
                value={newReview.rating}
                onChange={e => setNewReview({...newReview, rating: Number(e.target.value)})}
                style={{ width: 'auto', minWidth: '140px' }}
              >
                {[5,4,3,2,1].map(n => <option key={n} value={n}>{n} Star{n > 1 ? 's' : ''}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label className="label">Review</label>
              <textarea
                className="input"
                value={newReview.reviewDetail}
                onChange={e => setNewReview({...newReview, reviewDetail: e.target.value})}
                placeholder="Share your thoughts about this product..."
                required
                rows={4}
              />
            </div>
            <div className="flex gap-sm">
              <button type="submit" className="btn btn-primary">Submit Review</button>
              <button type="button" className="btn btn-outline" onClick={() => setShowReviewForm(false)}>Cancel</button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-2 gap-lg" style={{ marginTop: '24px' }}>
          {product.reviews && product.reviews.length > 0 ? (
            product.reviews.map((review: any) => (
              <div key={review._id} className="review-card">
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
      )}

      {activeTab === 'faqs' && (
          <div className="faqs-content fade-in">
            <h2 style={{ marginBottom: '24px', fontSize: '1.5rem', fontWeight: 700 }}>Frequently Asked Questions</h2>
            <div className="faq-item" style={{ marginBottom: '16px', borderBottom: '1px solid var(--color-gray-100)', paddingBottom: '16px' }}>
              <h4 style={{ fontWeight: 600, fontSize: '1.1rem', marginBottom: '8px' }}>What is the return policy?</h4>
              <p style={{ color: 'var(--color-gray-500)' }}>You can return any unused item in its original condition within 30 days of delivery.</p>
            </div>
            <div className="faq-item" style={{ marginBottom: '16px', borderBottom: '1px solid var(--color-gray-100)', paddingBottom: '16px' }}>
              <h4 style={{ fontWeight: 600, fontSize: '1.1rem', marginBottom: '8px' }}>How do I track my order?</h4>
              <p style={{ color: 'var(--color-gray-500)' }}>Once your order ships, we'll send you an email with tracking details. You can also view your order status in your dashboard.</p>
            </div>
            <div className="faq-item" style={{ marginBottom: '16px', borderBottom: '1px solid var(--color-gray-100)', paddingBottom: '16px' }}>
              <h4 style={{ fontWeight: 600, fontSize: '1.1rem', marginBottom: '8px' }}>Are the materials sustainably sourced?</h4>
              <p style={{ color: 'var(--color-gray-500)' }}>We are committed to sustainability and work with certified suppliers to ensure ethical material sourcing.</p>
            </div>
          </div>
        )}
      </div>
      
      {/* Size Guide Modal */}
      {showSizeGuide && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ backgroundColor: 'var(--color-white)', borderRadius: '12px', padding: '24px', maxWidth: '600px', width: '100%', position: 'relative', maxHeight: '90vh', overflowY: 'auto' }}>
            <button 
              onClick={() => setShowSizeGuide(false)}
              style={{ position: 'absolute', top: '16px', right: '16px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.5rem', lineHeight: 1 }}
            >
              &times;
            </button>
            <h2 style={{ marginBottom: '24px', fontSize: '1.5rem' }}>Size Guide</h2>
            <p style={{ marginBottom: '16px', color: 'var(--color-gray-600)' }}>Use this standard sizing chart to find your perfect fit.</p>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--color-gray-50)', borderBottom: '2px solid var(--color-gray-200)' }}>
                    <th style={{ padding: '12px 16px' }}>Size</th>
                    <th style={{ padding: '12px 16px' }}>Chest (in)</th>
                    <th style={{ padding: '12px 16px' }}>Waist (in)</th>
                    <th style={{ padding: '12px 16px' }}>Hips (in)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderBottom: '1px solid var(--color-gray-100)' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 600 }}>S (Small)</td>
                    <td style={{ padding: '12px 16px' }}>34 - 36</td>
                    <td style={{ padding: '12px 16px' }}>28 - 30</td>
                    <td style={{ padding: '12px 16px' }}>35 - 37</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--color-gray-100)' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 600 }}>M (Medium)</td>
                    <td style={{ padding: '12px 16px' }}>38 - 40</td>
                    <td style={{ padding: '12px 16px' }}>32 - 34</td>
                    <td style={{ padding: '12px 16px' }}>39 - 41</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--color-gray-100)' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 600 }}>L (Large)</td>
                    <td style={{ padding: '12px 16px' }}>42 - 44</td>
                    <td style={{ padding: '12px 16px' }}>36 - 38</td>
                    <td style={{ padding: '12px 16px' }}>43 - 45</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--color-gray-100)' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 600 }}>XL (X-Large)</td>
                    <td style={{ padding: '12px 16px' }}>46 - 48</td>
                    <td style={{ padding: '12px 16px' }}>40 - 42</td>
                    <td style={{ padding: '12px 16px' }}>47 - 49</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div style={{ marginTop: '24px', padding: '16px', backgroundColor: 'var(--color-gray-50)', borderRadius: '8px', fontSize: '0.875rem', color: 'var(--color-gray-600)' }}>
              <strong>How to measure:</strong><br />
              <strong>Chest:</strong> Measure under arms around the fullest part of the chest.<br />
              <strong>Waist:</strong> Measure around the natural waistline, keeping the tape comfortably loose.<br />
              <strong>Hips:</strong> Measure around the fullest part of the body, usually 8" below natural waist.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductDetails;
