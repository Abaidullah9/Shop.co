import { useState, useEffect, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Minus, Plus, Ruler, CheckCircle2, ShoppingBag, ChevronDown } from 'lucide-react';
import { toast } from 'react-hot-toast';
import type { Color, Order, Product, ProductImage, ProductVariant, Review, Size } from '@shared/types';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import './ProductDetails.css';
import SizeChartModal from '../components/SizeChartModal';
import StarRating from '../components/StarRating';

const REVIEWS_PAGE_SIZE = 6;

const FALLBACK_PRODUCT_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='750' viewBox='0 0 600 750'%3E%3Crect width='600' height='750' fill='%23f6f6f7'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%239ca3af' font-family='sans-serif' font-size='20' font-weight='600'%3ESHOP.CO%3C/text%3E%3C/svg%3E";

const PRODUCT_FAQS = [
  {
    q: 'What is the return and exchange policy?',
    a: 'Unused items with original tags attached can be returned within 30 days of delivery for a full refund or size exchange.',
  },
  {
    q: 'How can I track my order after checkout?',
    a: 'Signed-in customers can track real-time order statuses directly from Account → Order History. You will also receive status updates by email.',
  },
  {
    q: 'How do I choose the right size?',
    a: 'Open the Size Guide next to the size selector to compare chest, waist, and hip measurements in inches. If you are between sizes, we recommend sizing up for a relaxed drape.',
  },
] as const;

const isLightHexColor = (hex?: string): boolean => {
  if (!hex) return false;
  const cleaned = hex.replace('#', '').trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return false;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 >= 186;
};

const ProductDetails = () => {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState<string>('');
  const { addToCart } = useCart();
  const { user } = useAuth();
  const [addingToCart, setAddingToCart] = useState(false);

  const [activeTab, setActiveTab] = useState<'details' | 'reviews' | 'faqs'>('details');
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [newReview, setNewReview] = useState({ rating: 5, reviewDetail: '' });
  const [canReview, setCanReview] = useState(false);
  const [reviewSort, setReviewSort] = useState<'latest' | 'highest' | 'lowest'>('latest');
  const [visibleReviewCount, setVisibleReviewCount] = useState(REVIEWS_PAGE_SIZE);

  useEffect(() => {
    const controller = new AbortController();
    const checkCanReview = async () => {
      if (!user || !id) {
        setCanReview(false);
        return;
      }
      try {
        const res = await api.get('/orders/my-orders', { signal: controller.signal });
        const orders: Order[] = Array.isArray(res.data?.data) ? res.data.data : [];
        const hasDelivered = orders.some(
          (order) =>
            order.orderStatus?.toLowerCase() === 'delivered' &&
            order.products.some((p) => {
              const prodId = typeof p.productId === 'object' ? p.productId?._id : p.productId;
              return prodId === id;
            })
        );
        setCanReview(hasDelivered);
      } catch {
        // Ignore abort / unauthenticated errors
      }
    };
    void checkCanReview();
    return () => controller.abort();
  }, [user, id]);

  useEffect(() => {
    const controller = new AbortController();
    const fetchProduct = async () => {
      if (!id) return;
      try {
        setLoading(true);
        setError('');
        const res = await api.get(`/products/${id}`, { signal: controller.signal });
        const data: Product | null = res.data?.data ?? null;

        if (!data) {
          throw new Error('Product not found');
        }

        setProduct(data);
        setSelectedSize('');
        setQuantity(1);
        setVisibleReviewCount(REVIEWS_PAGE_SIZE);

        if (data.productImages && data.productImages.length > 0) {
          const primary = data.productImages.find((img) => img.isPrimary) || data.productImages[0];
          setActiveImage(primary?.url || '');
        }

        if (data.variants && data.variants.length > 0) {
          const firstColor = data.variants[0]?.colorId;
          setSelectedColor(typeof firstColor === 'object' ? firstColor?._id || '' : firstColor || '');
        }
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'CanceledError') return;
        const axiosErr = err as { response?: { data?: { message?: string } } };
        setError(axiosErr.response?.data?.message || 'Product not found or unavailable');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void fetchProduct();
    return () => controller.abort();
  }, [id]);

  useEffect(() => {
    if (selectedColor && product?.productImages) {
      const colorImg = product.productImages.find((img: ProductImage) => img.colorId === selectedColor);
      if (colorImg) {
        setActiveImage(colorImg.url);
      }
    }
  }, [selectedColor, product]);

  useEffect(() => {
    setQuantity(1);
  }, [selectedColor, selectedSize]);

  useEffect(() => {
    if (product?.productName) {
      document.title = `${product.productName} | SHOP.CO`;
    }
  }, [product?.productName]);

  const sortedReviews = useMemo(() => {
    const list = [...(product?.reviews || [])];
    if (reviewSort === 'highest') return list.sort((a, b) => b.rating - a.rating);
    if (reviewSort === 'lowest') return list.sort((a, b) => a.rating - b.rating);
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [product?.reviews, reviewSort]);

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !product) {
      toast.error('Please sign in to write a review.');
      return;
    }
    try {
      await api.post('/reviews', {
        productId: product._id,
        rating: newReview.rating,
        reviewDetail: newReview.reviewDetail,
      });
      toast.success('Review published');
      setShowReviewForm(false);
      setNewReview({ rating: 5, reviewDetail: '' });
      const res = await api.get(`/products/${id}`);
      setProduct(res.data.data);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || 'Failed to submit review');
    }
  };

  if (loading) {
    return (
      <div className="product-details-page container" aria-busy="true" aria-label="Loading product">
        <div className="skeleton pd-skeleton-crumb" />
        <div className="product-main">
          <div className="product-gallery">
            <div className="skeleton pd-skeleton-main-img" />
          </div>
          <div className="product-info-details">
            <div className="skeleton pd-skeleton-title" />
            <div className="skeleton pd-skeleton-price" />
            <div className="skeleton pd-skeleton-block" />
            <div className="skeleton pd-skeleton-block" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container empty-state">
        <h2>Product not found</h2>
        {error && <p>{error}</p>}
        <Link to="/shop" className="btn btn-primary">
          Back to Catalog
        </Link>
      </div>
    );
  }

  const variants: ProductVariant[] = product.variants || [];
  const getColorObj = (v: ProductVariant): Color | null =>
    typeof v.colorId === 'object' && v.colorId !== null ? v.colorId : null;
  const getSizeObj = (v: ProductVariant): Size | null =>
    typeof v.sizeId === 'object' && v.sizeId !== null ? v.sizeId : null;

  const availableColors: Color[] = Array.from(
    new Map(
      variants
        .map(getColorObj)
        .filter((c): c is Color => Boolean(c?._id))
        .map((c) => [c._id, c])
    ).values()
  );

  const availableSizes: Size[] = Array.from(
    new Map(
      variants
        .map(getSizeObj)
        .filter((s): s is Size => Boolean(s?._id))
        .map((s) => [s._id, s])
    ).values()
  );

  const currentVariant = variants.find(
    (v) => getColorObj(v)?._id === selectedColor && getSizeObj(v)?._id === selectedSize
  );

  let priceDisplay = '---';
  if (currentVariant) {
    priceDisplay = `$${Number(currentVariant.variantPrice).toFixed(2)}`;
  } else if (variants.length > 0) {
    const prices = variants.map((v) => v.variantPrice);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    priceDisplay =
      minPrice === maxPrice
        ? `$${minPrice.toFixed(2)}`
        : `$${minPrice.toFixed(2)} – $${maxPrice.toFixed(2)}`;
  }

  const stock = currentVariant ? currentVariant.stockQuantity : 0;
  const selectedColorObj = availableColors.find((c) => c._id === selectedColor);
  const selectedColorName = selectedColorObj?.productColorName || selectedColorObj?.colorName || '';
  const categoryObj =
    typeof product.categoryId === 'object' && product.categoryId !== null ? product.categoryId : null;

  let buttonText = 'Add to Bag';
  let isButtonDisabled = false;

  if (!selectedColor) {
    buttonText = 'Select Color';
    isButtonDisabled = true;
  } else if (!selectedSize) {
    buttonText = 'Select Size';
    isButtonDisabled = true;
  } else if (!currentVariant) {
    buttonText = 'Unavailable Combination';
    isButtonDisabled = true;
  } else if (stock <= 0) {
    buttonText = 'Out of Stock';
    isButtonDisabled = true;
  } else if (addingToCart) {
    buttonText = 'Adding...';
    isButtonDisabled = true;
  }

  const handleAddToCart = async () => {
    if (!currentVariant) return toast.error('Please select a valid Color and Size.');
    if (quantity > stock) return toast.error('Not enough stock available for this variant.');

    try {
      setAddingToCart(true);
      await addToCart(currentVariant._id, quantity);
      toast.success(`Added ${quantity} item${quantity > 1 ? 's' : ''} to bag`);
    } catch {
      toast.error('Failed to add to bag');
    } finally {
      setAddingToCart(false);
    }
  };

  return (
    <div className="product-details-page container">
      <Helmet>
        <title>{`${product.productName} | SHOP.CO`}</title>
        <meta name="description" content={product.productDescription || 'View product details on SHOP.CO.'} />
      </Helmet>

      <nav className="breadcrumb" aria-label="Breadcrumb">
        <button type="button" className="btn-back hide-desktop" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <Link to="/">Home</Link>
        <span aria-hidden="true">/</span>
        <Link to="/shop">Shop</Link>
        {categoryObj && (
          <>
            <span aria-hidden="true">/</span>
            <Link to={`/shop?category=${encodeURIComponent(categoryObj._id)}`}>
              {categoryObj.categoryName}
            </Link>
          </>
        )}
        <span aria-hidden="true">/</span>
        <span className="breadcrumb-current">{product.productName}</span>
      </nav>

      <div className="product-main">
        <div className="product-gallery">
          {product.productImages && product.productImages.length > 1 && (
            <div className="thumbnail-list">
              {product.productImages.map((img, idx) => (
                <button
                  key={img._id || `${img.url}-${idx}`}
                  type="button"
                  className={`thumbnail-btn${activeImage === img.url ? ' active' : ''}`}
                  aria-label={`View product image ${idx + 1}`}
                  onClick={() => {
                    setActiveImage(img.url);
                    if (img.colorId) setSelectedColor(img.colorId);
                  }}
                >
                  <img
                    src={img.url}
                    alt={`${product.productName} view ${idx + 1}`}
                    className={`thumbnail${activeImage === img.url ? ' active' : ''}`}
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                    }}
                  />
                </button>
              ))}
            </div>
          )}

          <div className="main-image-container">
            <img
              src={activeImage || FALLBACK_PRODUCT_IMAGE}
              alt={product.productName}
              className="main-image"
              onError={(e) => {
                e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
              }}
            />
          </div>
        </div>

        <div className="product-info-details">
          <h1 className="product-title">{product.productName}</h1>

          <div className="pd-rating-row">
            <StarRating rating={product.averageRatings || 0} size={18} />
            <span className="rating-text tabular-nums">
              {(product.averageRatings || 0).toFixed(1)} / 5 ({sortedReviews.length} review
              {sortedReviews.length !== 1 ? 's' : ''})
            </span>
          </div>

          <div className="product-price tabular-nums">
            <span>{priceDisplay}</span>
            {currentVariant && stock > 0 && stock <= 5 && (
              <span className="pd-stock-pill low">Only {stock} left</span>
            )}
            {currentVariant && stock <= 0 && <span className="pd-stock-pill out">Out of Stock</span>}
          </div>

          <p className="product-description-lead">{product.productDescription}</p>

          <hr className="divider" />

          {availableColors.length > 0 && (
            <div className="selector-group">
              <span className="selector-label">
                Color: <strong>{selectedColorName || 'Select'}</strong>
              </span>
              <div className="flex gap-sm flex-wrap">
                {availableColors.map((color) => {
                  const hasStock = variants.some(
                    (v) => getColorObj(v)?._id === color._id && v.stockQuantity > 0
                  );
                  const colorLabel = color.productColorName || color.colorName || 'Color';
                  const isLight = isLightHexColor(color.hexCode);
                  return (
                    <button
                      key={color._id}
                      type="button"
                      className={`color-circle${selectedColor === color._id ? ' active' : ''}${!hasStock ? ' out-of-stock' : ''}`}
                      style={{ backgroundColor: color.hexCode || '#0b0b0c' }}
                      onClick={() => setSelectedColor(color._id)}
                      aria-label={`${colorLabel}${!hasStock ? ' (Out of stock)' : ''}`}
                      aria-pressed={selectedColor === color._id}
                      title={`${colorLabel}${!hasStock ? ' (Out of stock)' : ''}`}
                    >
                      {selectedColor === color._id && (
                        <span
                          className="color-check"
                          style={{
                            color: isLight ? '#0b0b0c' : '#ffffff',
                            textShadow: isLight ? 'none' : '0 1px 2px rgba(0,0,0,0.45)',
                          }}
                        >
                          ✓
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {availableSizes.length > 0 && (
            <div className="selector-group">
              <div className="selector-header-row">
                <span className="selector-label">Choose Size</span>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setShowSizeGuide(true)}
                >
                  <Ruler size={14} aria-hidden="true" /> Size Guide
                </button>
              </div>
              <div className="flex gap-sm flex-wrap">
                {availableSizes.map((size) => {
                  const variantForSize = variants.find(
                    (v) => getColorObj(v)?._id === selectedColor && getSizeObj(v)?._id === size._id
                  );
                  const isAvailable = Boolean(variantForSize && variantForSize.stockQuantity > 0);

                  return (
                    <button
                      key={size._id}
                      type="button"
                      className={`size-btn${selectedSize === size._id ? ' active' : ''}${!isAvailable ? ' disabled' : ''}`}
                      aria-pressed={selectedSize === size._id}
                      onClick={() => setSelectedSize(size._id)}
                    >
                      {size.sizeName}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="add-to-cart-container">
            <div className="quantity-selector">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                <Minus size={18} aria-hidden="true" />
              </button>
              <span className="tabular-nums" aria-live="polite">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => q + 1)}
                disabled={!currentVariant || quantity >= stock}
              >
                <Plus size={18} aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              className="add-cart-btn"
              onClick={() => void handleAddToCart()}
              disabled={isButtonDisabled}
            >
              <ShoppingBag size={18} aria-hidden="true" />
              {buttonText}
            </button>
          </div>
        </div>
      </div>

      {/* Information Tabs */}
      <div className="tabs-container" role="tablist" aria-label="Product information">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'details'}
          className={`tab-btn${activeTab === 'details' ? ' active' : ''}`}
          onClick={() => setActiveTab('details')}
        >
          Product Details
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'reviews'}
          className={`tab-btn${activeTab === 'reviews' ? ' active' : ''}`}
          onClick={() => setActiveTab('reviews')}
        >
          Reviews ({sortedReviews.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'faqs'}
          className={`tab-btn${activeTab === 'faqs' ? ' active' : ''}`}
          onClick={() => setActiveTab('faqs')}
        >
          Care & FAQs
        </button>
      </div>

      <div className="tab-content-section">
        {activeTab === 'details' && (
          <div className="product-details-content animate-fade-in" role="tabpanel">
            <h2 className="pd-tab-heading">About This Garment</h2>
            <p className="product-description">{product.productDescription}</p>
          </div>
        )}

        {activeTab === 'reviews' && (
          <div className="pd-reviews-panel animate-fade-in" role="tabpanel">
            <div className="pd-reviews-header">
              <h2 className="pd-tab-heading">
                Verified Reviews <span className="rating-text">({sortedReviews.length})</span>
              </h2>
              <div className="flex gap-sm flex-wrap items-center">
                <select
                  aria-label="Sort reviews"
                  className="input pd-review-sort"
                  value={reviewSort}
                  onChange={(e) => setReviewSort(e.target.value as 'latest' | 'highest' | 'lowest')}
                >
                  <option value="latest">Latest</option>
                  <option value="highest">Highest Rated</option>
                  <option value="lowest">Lowest Rated</option>
                </select>
                {user ? (
                  canReview ? (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setShowReviewForm((s) => !s)}
                    >
                      {showReviewForm ? 'Cancel Review' : 'Write a Review'}
                    </button>
                  ) : (
                    <span className="pd-buyer-note">Only verified buyers can review</span>
                  )
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => navigate('/auth/login')}
                  >
                    Sign In to Review
                  </button>
                )}
              </div>
            </div>

            {showReviewForm && canReview && (
              <form onSubmit={handleAddReview} className="review-form">
                <h3 className="pd-review-form-title">Write Your Review</h3>
                <div className="input-group">
                  <label htmlFor="review-rating" className="label">Rating</label>
                  <select
                    id="review-rating"
                    className="input pd-rating-select"
                    value={newReview.rating}
                    onChange={(e) => setNewReview({ ...newReview, rating: Number(e.target.value) })}
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} Star{n > 1 ? 's' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label htmlFor="review-detail" className="label">Review</label>
                  <textarea
                    id="review-detail"
                    className="input"
                    value={newReview.reviewDetail}
                    onChange={(e) => setNewReview({ ...newReview, reviewDetail: e.target.value })}
                    placeholder="Share your experience with fit, fabric, and finish..."
                    required
                    rows={4}
                  />
                </div>
                <div className="flex gap-sm">
                  <button type="submit" className="btn btn-primary btn-sm">
                    Publish Review
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setShowReviewForm(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="pd-reviews-grid">
              {sortedReviews.length > 0 ? (
                sortedReviews.slice(0, visibleReviewCount).map((review: Review) => {
                  const reviewerName =
                    typeof review.userId === 'object' && review.userId !== null
                      ? review.userId.userName
                      : 'Verified Buyer';
                  return (
                    <article key={review._id} className="pd-review-card">
                      <StarRating rating={review.rating} size={16} />
                      <div className="pd-reviewer-row">
                        <h3>{reviewerName}</h3>
                        <CheckCircle2 size={16} className="pd-verified-icon" aria-label="Verified Buyer" />
                      </div>
                      <p className="pd-review-body">"{review.reviewDetail}"</p>
                      <span className="pd-review-date">
                        Posted {new Date(review.createdAt).toLocaleDateString()}
                      </span>
                    </article>
                  );
                })
              ) : (
                <p className="pd-empty-reviews">No reviews yet for this product.</p>
              )}
            </div>

            {sortedReviews.length > visibleReviewCount && (
              <div className="pd-load-more">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setVisibleReviewCount((c) => c + REVIEWS_PAGE_SIZE)}
                >
                  Load More Reviews
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'faqs' && (
          <div className="faqs-content animate-fade-in" role="tabpanel">
            <h2 className="pd-tab-heading">Care & Frequently Asked Questions</h2>
            <div className="faq-list">
              {PRODUCT_FAQS.map((item) => (
                <details key={item.q} className="faq-accordion">
                  <summary className="faq-summary">
                    <span>{item.q}</span>
                    <ChevronDown size={18} className="faq-chevron" aria-hidden="true" />
                  </summary>
                  <p className="faq-answer">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        )}
      </div>

      <SizeChartModal isOpen={showSizeGuide} onClose={() => setShowSizeGuide(false)} />
    </div>
  );
};

export default ProductDetails;
