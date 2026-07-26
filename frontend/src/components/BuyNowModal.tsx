import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Loader } from 'lucide-react';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import './BuyNowModal.css';

interface BuyNowModalProps {
  productId: string | null;
  isOpen: boolean;
  onClose: () => void;
  mode?: 'cart' | 'buy' | 'both';
}

const BuyNowModal = ({ productId, isOpen, onClose, mode = 'both' }: BuyNowModalProps) => {
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  
  const { clearCart, addToCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen && productId) {
      fetchProduct();
    } else {
      setProduct(null);
      setSelectedColor('');
      setSelectedSize('');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, productId]);

  const fetchProduct = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/products/${productId}`);
      const data = res.data.data;
      setProduct(data);
      if (data.variants && data.variants.length > 0) {
        setSelectedColor(data.variants[0].colorId?._id || '');
      }
    } catch {
      toast.error('Failed to load product details');
      onClose();
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const availableColors = product ? Array.from(new Set(product.variants?.map((v: any) => v.colorId?._id))).map(id => product.variants.find((v: any) => v.colorId?._id === id)?.colorId).filter(Boolean) : [];
  const availableSizes = product ? Array.from(new Set(product.variants?.map((v: any) => v.sizeId?._id))).map(id => product.variants.find((v: any) => v.sizeId?._id === id)?.sizeId).filter(Boolean) : [];

  const handleAddToCart = async () => {
    if (!selectedColor) return toast.error('Please select a color');
    if (!selectedSize) return toast.error('Please select a size');

    const variant = product?.variants?.find(
      (v: any) => v.colorId?._id === selectedColor && v.sizeId?._id === selectedSize
    );

    if (!variant) return toast.error('Selected combination not available');
    if (variant.stockQuantity < 1) return toast.error('Not enough stock available');

    try {
      setIsProcessing(true);
      await addToCart(variant._id, 1);
      toast.success('Added to cart successfully!');
      onClose();
    } catch {
      toast.error('Failed to add to cart');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCheckout = async () => {
    if (!selectedColor) return toast.error('Please select a color');
    if (!selectedSize) return toast.error('Please select a size');

    const variant = product?.variants?.find(
      (v: any) => v.colorId?._id === selectedColor && v.sizeId?._id === selectedSize
    );

    if (!variant) return toast.error('Selected combination not available');
    if (variant.stockQuantity < 1) return toast.error('Not enough stock available');

    try {
      setIsProcessing(true);
      await clearCart();
      await addToCart(variant._id, 1);
      
      let hasDefaultAddress = false;
      let shippingAddress = null;
      
      if (user) {
        try {
          const addressRes = await api.get('/shipping-addresses');
          const addresses = addressRes.data.data;
          const defaultAddr = addresses?.find((a: any) => a.isDefault) || (addresses?.length > 0 ? addresses[0] : null);
          if (defaultAddr) {
            hasDefaultAddress = true;
            shippingAddress = defaultAddr;
          }
        } catch (err) {
          console.error("Could not fetch user profile for address", err);
        }
      }

      if (hasDefaultAddress && shippingAddress) {
        const orderPayload = {
          shippingAddress: {
            userName: user.userName,
            phone: shippingAddress.phone || (user as any).phone || '',
            street: shippingAddress.street,
            city: shippingAddress.city,
            state: shippingAddress.state || '',
            country: shippingAddress.country,
            zipcode: shippingAddress.zipcode || '',
            email: user.userEmail
          },
          paymentMethod: 'Stripe',
          idempotencyKey: (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).substring(2)
        };
        
        const orderRes = await api.post('/orders', orderPayload);
        const orderId = orderRes.data.data._id;
        
        const stripeRes = await api.post(`/payments/create-checkout-session`, { orderId });
        if (stripeRes.data.success && stripeRes.data.data.url) {
          window.location.href = stripeRes.data.data.url;
        } else {
          toast.error("Failed to initialize payment.");
          navigate('/checkout');
        }
      } else {
        navigate('/checkout');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to process Buy Now');
    } finally {
      setIsProcessing(false);
      onClose();
    }
  };

  return (
    <div className="modal-overlay">
      <div className="buy-now-modal">
        <button className="close-btn" onClick={onClose}><X size={20} /></button>
        
        {loading || !product ? (
          <div className="modal-loading"><Loader className="spinner" size={32} /></div>
        ) : (
          <div className="modal-content">
            <h2 className="modal-title">Buy {product.productName}</h2>
            <div className="modal-price">
              <span className="price">${product.price?.toFixed(2)}</span>
              {product.originalPrice && <span className="original-price">${product.originalPrice?.toFixed(2)}</span>}
            </div>
            
            <div className="modal-section">
              <label>Select Color</label>
              <div className="color-selector">
                {availableColors.map((color: any) => (
                  <button
                    key={color._id}
                    className={`color-btn ${selectedColor === color._id ? 'selected' : ''}`}
                    style={{ backgroundColor: color.hexCode }}
                    onClick={() => setSelectedColor(color._id)}
                    title={color.colorName}
                  />
                ))}
              </div>
            </div>

            <div className="modal-section">
              <label>Select Size</label>
              <div className="size-selector">
                {availableSizes.map((size: any) => {
                  const isAvailable = product.variants.some((v: any) => v.colorId?._id === selectedColor && v.sizeId?._id === size._id && v.stockQuantity > 0);
                  return (
                    <button
                      key={size._id}
                      className={`size-btn ${selectedSize === size._id ? 'selected' : ''} ${!isAvailable ? 'disabled' : ''}`}
                      onClick={() => isAvailable && setSelectedSize(size._id)}
                      disabled={!isAvailable}
                    >
                      {size.sizeName}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              {(mode === 'cart' || mode === 'both') && (
                <button 
                  className="btn btn-outline" 
                  style={{ flex: 1, padding: '12px' }}
                  onClick={handleAddToCart}
                  disabled={isProcessing}
                >
                  Add to Cart
                </button>
              )}
              {(mode === 'buy' || mode === 'both') && (
                <button 
                  className="btn btn-primary modal-checkout-btn" 
                  style={{ flex: 1 }}
                  onClick={handleCheckout}
                  disabled={isProcessing}
                >
                  {isProcessing ? 'Processing...' : 'Proceed to Checkout'}
                </button>
              )}
            </div>
            <p className="modal-help-text">
              {mode === 'cart' ? 'Item will be added to your cart.' : (user ? "If you have a default address, this will immediately proceed to payment via Stripe." : "You will be redirected to checkout.")}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default BuyNowModal;
