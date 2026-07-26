import { useState, useEffect, useRef } from 'react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useAddress } from '../../context/AddressContext';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Tag, X, Loader2, ShieldCheck } from 'lucide-react';
import api from '../../services/api';
import '../Cart.css';
import './Checkout.css';

const Checkout = () => {
  const { cart, loading: cartLoading } = useCart();
  const { user, isLoading: authLoading } = useAuth();
  const { addresses, fetchAddresses } = useAddress();
  const navigate = useNavigate();

  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'Stripe' | 'COD'>('Stripe');
  const [couponCode, setCouponCode] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [couponError, setCouponError] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponApplied, setCouponApplied] = useState(false);
  const [couponDetails, setCouponDetails] = useState<{ code: string; type: string; discount: number } | null>(null);
  const [redirectingToStripe, setRedirectingToStripe] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetchAddresses();
  }, [fetchAddresses]);

  useEffect(() => {
    if (addresses.length > 0 && !selectedAddressId) {
      const defaultAddr = addresses.find((a: any) => a.isDefault);
      if (defaultAddr) setSelectedAddressId(defaultAddr._id);
      else setSelectedAddressId(addresses[0]._id);
    }
  }, [addresses, selectedAddressId]);

  // Debounced auto-validate coupon
  useEffect(() => {
    if (!couponCode || couponCode.length < 3) {
      if (couponApplied && !couponDetails) {
        // Don't clear if a coupon was already applied
      }
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (!couponApplied) handleApplyCoupon();
    }, 800);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [couponCode]);

  if (cartLoading || authLoading) {
    return (
      <div className="checkout-loading-container">
        <Loader2 size={32} className="spinner" />
        <p style={{ marginTop: 12, color: 'var(--color-gray-500)' }}>Loading checkout...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="checkout-empty-state">
        <div className="checkout-empty-icon"><ShieldCheck size={48} /></div>
        <h2>Please log in</h2>
        <p>You must be logged in to proceed to checkout.</p>
        <Link to="/auth/login" className="btn btn-primary">Log In</Link>
      </div>
    );
  }

  if (!cart || !cart.products || cart.products.length === 0) {
    return (
      <div className="checkout-empty-state">
        <h2>Your cart is empty</h2>
        <p>Please add items to your cart before checking out.</p>
        <Link to="/shop" className="btn btn-primary">Continue Shopping</Link>
      </div>
    );
  }

  const subtotal = cart.products.reduce((sum: number, item: any) => {
    return sum + (item.variantPrice * item.quantityOrderedByUser);
  }, 0);

  const deliveryFee = 0;
  const total = subtotal + deliveryFee - discountAmount;

  const handleApplyCoupon = async (silent = false) => {
    if (!couponCode || couponCode.length < 2) return;
    setCouponLoading(true);
    try {
      const res = await api.post('/coupons/validate', { couponCode, cartSubtotal: subtotal });
      const data = res.data.data;
      setDiscountAmount(data.totalDiscount || 0);
      setCouponError('');
      setCouponApplied(true);
      setCouponDetails({ code: couponCode, type: data.couponType || 'discount', discount: data.totalDiscount || 0 });
      if (!silent) toast.success(`Coupon applied! You save $${(data.totalDiscount || 0).toFixed(2)}`);
    } catch (err: any) {
      if (!silent) {
        setDiscountAmount(0);
        setCouponError(err.response?.data?.message || 'Invalid coupon');
        setCouponApplied(false);
        setCouponDetails(null);
      }
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setCouponCode('');
    setDiscountAmount(0);
    setCouponError('');
    setCouponApplied(false);
    setCouponDetails(null);
  };

  const handleCheckout = async () => {
    if (addresses.length > 0 && !selectedAddressId) {
      toast.error("Please select a shipping address.");
      return;
    }
    setCheckoutLoading(true);
    try {
      const selectedAddr = addresses.find((a: any) => a._id === selectedAddressId);
      if (!selectedAddr) {
        toast.error("Please add a shipping address in your profile first.");
        setCheckoutLoading(false);
        return;
      }
      
      const orderPayload = {
        shippingAddress: {
          userName: user.userName,
          phone: selectedAddr.phone || (user as any).phoneNumber || "0000000000",
          street: selectedAddr.street,
          city: selectedAddr.city,
          state: selectedAddr.state,
          country: selectedAddr.country,
          zipcode: selectedAddr.zipcode
        },
        paymentMethod: paymentMethod,
        couponCode: couponApplied ? couponCode : undefined,
        idempotencyKey: crypto.randomUUID()
      };
      
      const orderRes = await api.post('/orders', orderPayload);
      const orderId = orderRes.data.data._id;
      
      if (paymentMethod === 'Stripe') {
        setRedirectingToStripe(true);
        const checkoutRes = await api.post('/payments/create-checkout-session', { orderId });
        if (checkoutRes.data.data.url) {
          window.location.href = checkoutRes.data.data.url;
        }
      } else {
        // COD
        navigate(`/checkout/success?session_id=cod_${orderId}`);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.response?.data?.error || 'Checkout failed');
      setCheckoutLoading(false);
    }
  };

  return (
    <div className="container cart-page">
      <div className="flex items-center gap-md" style={{ marginBottom: '24px' }}>
        <button className="btn btn-outline hide-desktop" style={{ padding: '8px 12px', minHeight: 'auto', borderRadius: '8px' }} onClick={() => navigate(-1)}>
          ← Back
        </button>
        <h1 className="cart-title" style={{ margin: 0 }}>Checkout</h1>
      </div>
      <div className="cart-layout">
        
        {/* Left column: Address and Payment */}
        <div className="checkout-details">
          <div className="checkout-section">
            <h2 className="checkout-section-title">1. Shipping Address</h2>
            {addresses.length > 0 ? (
              <div className="checkout-address-grid">
                {addresses.map((a: any) => (
                  <div 
                    key={a._id} 
                    onClick={() => setSelectedAddressId(a._id)}
                    className={`checkout-address-card${selectedAddressId === a._id ? ' selected' : ''}`}
                  >
                    <div className="checkout-address-street">{a.street}</div>
                    <div className="checkout-address-detail">{a.city}, {a.state} {a.zipcode}</div>
                    <div className="checkout-address-detail">{a.country}</div>
                    <div className="checkout-address-detail" style={{ marginTop: '8px' }}>{a.phone}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="checkout-no-address">
                <p>You don't have any saved shipping addresses.</p>
                <Link to="/profile/addresses" className="btn btn-outline">Add Address</Link>
              </div>
            )}
          </div>

          <div className="checkout-section">
            <h2 className="checkout-section-title">2. Payment Method</h2>
            <div className="checkout-payment-options">
              <label 
                className={`checkout-payment-option${paymentMethod === 'Stripe' ? ' selected' : ''}`}
              >
                <input 
                  type="radio" 
                  name="paymentMethod" 
                  value="Stripe" 
                  checked={paymentMethod === 'Stripe'} 
                  onChange={() => setPaymentMethod('Stripe')} 
                />
                <span className="checkout-payment-label">
                  Credit Card <span style={{ fontSize: '0.8rem', color: 'var(--color-gray-500)', fontWeight: 400 }}>(Stripe)</span>
                </span>
              </label>

              <label 
                className={`checkout-payment-option${paymentMethod === 'COD' ? ' selected' : ''}`}
              >
                <input 
                  type="radio" 
                  name="paymentMethod" 
                  value="COD" 
                  checked={paymentMethod === 'COD'} 
                  onChange={() => setPaymentMethod('COD')} 
                />
                <span className="checkout-payment-label">Cash on Delivery</span>
              </label>
            </div>
          </div>
        </div>

        {/* Right column: Order Summary */}
        <div className="checkout-summary">
          <h2 className="checkout-summary-title">Order Summary</h2>
          
          <div className="checkout-items">
            {cart.products.map((item: any) => (
              <div key={item.productVariantStockId} className="checkout-item">
                <img src={item.productImage} alt={item.productName} className="checkout-item-image" />
                <div className="checkout-item-info">
                  <div className="checkout-item-name">{item.productName}</div>
                  <div className="checkout-item-meta">{item.colorName} | {item.sizeName} | Qty: {item.quantityOrderedByUser}</div>
                </div>
                <div className="checkout-item-price">${(item.variantPrice * item.quantityOrderedByUser).toFixed(2)}</div>
              </div>
            ))}
          </div>

          <hr className="divider" />

          <div className="summary-row">
            <span>Subtotal</span>
            <span style={{ fontWeight: 700, color: 'var(--color-black)' }}>${subtotal.toFixed(2)}</span>
          </div>
          {deliveryFee > 0 && (
            <div className="summary-row">
              <span>Delivery Fee</span>
              <span style={{ fontWeight: 700, color: 'var(--color-black)' }}>${deliveryFee.toFixed(2)}</span>
            </div>
          )}
          {discountAmount > 0 && (
            <div className="summary-row discount">
              <span>Discount ({couponCode})</span>
              <span style={{ fontWeight: 700 }}>-${discountAmount.toFixed(2)}</span>
            </div>
          )}
          <hr className="divider" />
          <div className="summary-row" style={{ marginBottom: '24px' }}>
            <span style={{ fontSize: '1.25rem', fontWeight: 600 }}>Total</span>
            <span style={{ fontSize: '1.5rem', fontWeight: 700 }}>${Math.max(0, total).toFixed(2)}</span>
          </div>

          {/* Coupon Section */}
          <div className="checkout-coupon-area">
            {!couponApplied ? (
              <div className="checkout-coupon-row">
                <div className="checkout-coupon-input-wrapper">
                  <Tag size={16} className="checkout-coupon-icon" />
                  <input 
                    type="text" 
                    className="checkout-coupon-input" 
                    placeholder="Promo code" 
                    value={couponCode} 
                    onChange={(e) => {
                      setCouponCode(e.target.value.toUpperCase());
                      if (couponApplied) {
                        setCouponApplied(false);
                        setDiscountAmount(0);
                        setCouponDetails(null);
                      }
                    }}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleApplyCoupon(); }}
                  />
                  {couponLoading && <Loader2 size={18} className="spinner" style={{ position: 'absolute', right: '90px', top: '50%', transform: 'translateY(-50%)' }} />}
                </div>
                <button 
                  className="btn btn-primary checkout-coupon-apply" 
                  onClick={() => handleApplyCoupon()}
                  disabled={couponLoading || !couponCode}
                >
                  {couponLoading ? '...' : 'Apply'}
                </button>
              </div>
            ) : (
              <div className="checkout-coupon-applied">
                <div className="checkout-coupon-applied-left">
                  <Tag size={16} />
                  <div>
                    <strong>{couponDetails?.code}</strong>
                    <span className="checkout-coupon-applied-badge">Applied</span>
                  </div>
                </div>
                <button className="checkout-coupon-remove" onClick={handleRemoveCoupon} title="Remove coupon">
                  <X size={16} />
                </button>
              </div>
            )}
            {couponError && <p className="checkout-coupon-error">{couponError}</p>}
          </div>
          
          <button
            className="btn btn-primary checkout-pay-btn"
            onClick={handleCheckout}
            disabled={checkoutLoading || redirectingToStripe || (!selectedAddressId && !!user)}
          >
            {redirectingToStripe ? (
              <><Loader2 size={18} className="spinner" /> Redirecting to Stripe...</>
            ) : checkoutLoading ? (
              <><Loader2 size={18} className="spinner" /> Processing...</>
            ) : (
              `Pay $${Math.max(0, total).toFixed(2)}`
            )}
          </button>

          {paymentMethod === 'Stripe' && (
            <p className="checkout-secure-note">
              <ShieldCheck size={14} />
              Secure payment via Stripe
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Checkout;
