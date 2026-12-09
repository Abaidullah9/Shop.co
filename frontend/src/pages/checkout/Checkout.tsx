import { useState, useEffect, useRef, useCallback } from 'react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useAddress } from '../../context/AddressContext';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Tag, X, Loader2, ShieldCheck } from 'lucide-react';
import type { CartItem, ShippingAddress } from '@shared/types';
import api from '../../services/api';
import '../Cart.css';
import './Checkout.css';

const isSafeRedirectUrl = (rawUrl: string): boolean => {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const Checkout = () => {
  const { cart, loading: cartLoading } = useCart();
  const { user, isLoading: authLoading } = useAuth();
  const { addresses } = useAddress();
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
  const [guestAddress, setGuestAddress] = useState({
    userName: user?.userName || '',
    email: user?.userEmail || '',
    phone: '',
    street: '',
    city: '',
    state: '',
    country: '',
    zipcode: '',
  });
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (user && addresses.length === 0) {
      setGuestAddress((prev) => ({
        ...prev,
        userName: prev.userName || user.userName || '',
        email: prev.email || user.userEmail || '',
        phone: prev.phone || user.phoneNumber || '',
      }));
    }
  }, [user, addresses.length]);

  useEffect(() => {
    if (addresses.length > 0 && !selectedAddressId) {
      const defaultAddr = addresses.find((a: ShippingAddress) => a.isDefault);
      const chosenId = defaultAddr?._id || addresses[0]?._id || '';
      if (chosenId) setSelectedAddressId(chosenId);
    }
  }, [addresses, selectedAddressId]);

  const subtotal = (cart?.products || []).reduce((sum: number, item: CartItem) => {
    return sum + item.variantPrice * item.quantityOrderedByUser;
  }, 0);

  const handleApplyCoupon = useCallback(
    async (silent = false) => {
      if (!couponCode || couponCode.length < 2) return;
      setCouponLoading(true);
      try {
        const res = await api.post('/coupons/validate', { couponCode, cartSubtotal: subtotal });
        const data = res.data.data;
        const discount = data.totalDiscount || 0;
        setDiscountAmount(discount);
        setCouponError('');
        setCouponApplied(true);
        setCouponDetails({
          code: couponCode,
          type: data.coupon?.couponType || data.couponType || 'discount',
          discount,
        });
        if (!silent) toast.success(`Coupon applied! You save $${discount.toFixed(2)}`);
      } catch (err: unknown) {
        if (!silent) {
          const axiosErr = err as { response?: { data?: { message?: string } } };
          setDiscountAmount(0);
          setCouponError(axiosErr.response?.data?.message || 'Invalid coupon');
          setCouponApplied(false);
          setCouponDetails(null);
        }
      } finally {
        setCouponLoading(false);
      }
    },
    [couponCode, subtotal]
  );

  // Debounced auto-validate coupon
  useEffect(() => {
    if (!couponCode || couponCode.length < 3 || couponApplied) {
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      void handleApplyCoupon(true);
    }, 800);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [couponCode, couponApplied, handleApplyCoupon]);

  if (cartLoading || authLoading) {
    return (
      <div className="checkout-loading-container">
        <Loader2 size={32} className="spinner" aria-hidden="true" />
        <p style={{ marginTop: 12, color: 'var(--color-gray-500)' }}>Loading checkout...</p>
      </div>
    );
  }

  if (!cart || !cart.products || cart.products.length === 0) {
    return (
      <div className="checkout-empty-state">
        <h2>Your cart is empty</h2>
        <p>Please add items to your cart before checking out.</p>
        <Link to="/shop" className="btn btn-primary">
          Continue Shopping
        </Link>
      </div>
    );
  }

  const total = Math.max(0, subtotal - discountAmount);

  const handleRemoveCoupon = () => {
    setCouponCode('');
    setDiscountAmount(0);
    setCouponError('');
    setCouponApplied(false);
    setCouponDetails(null);
  };

  const handleCheckout = async () => {
    if (user && addresses.length > 0 && !selectedAddressId) {
      toast.error('Please select a shipping address.');
      return;
    }

    let shippingAddressData;

    if (user && addresses.length > 0) {
      const selectedAddr = addresses.find((a: ShippingAddress) => a._id === selectedAddressId);
      if (!selectedAddr) {
        toast.error('Please add a shipping address in your profile first.');
        return;
      }
      shippingAddressData = {
        userName: user.userName,
        phone: selectedAddr.phone || user.phoneNumber || '0000000000',
        street: selectedAddr.street,
        city: selectedAddr.city,
        state: selectedAddr.state || '',
        country: selectedAddr.country,
        zipcode: selectedAddr.zipcode || '',
      };
    } else {
      if (
        !guestAddress.userName ||
        !guestAddress.email ||
        !guestAddress.phone ||
        !guestAddress.street ||
        !guestAddress.city ||
        !guestAddress.country
      ) {
        toast.error('Please fill in all required shipping details.');
        return;
      }
      shippingAddressData = guestAddress;
    }

    setCheckoutLoading(true);
    try {
      const orderPayload = {
        shippingAddress: shippingAddressData,
        paymentMethod,
        couponCode: couponApplied ? couponCode : undefined,
        idempotencyKey:
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
      };

      const orderRes = await api.post('/orders', orderPayload);
      const orderId = orderRes.data.data._id;

      if (paymentMethod === 'Stripe') {
        setRedirectingToStripe(true);
        const checkoutRes = await api.post('/payments/create-checkout-session', { orderId });
        const redirectUrl = checkoutRes.data?.data?.url as string | undefined;
        if (redirectUrl && isSafeRedirectUrl(redirectUrl)) {
          window.location.href = redirectUrl;
        } else {
          toast.error('Could not start Stripe checkout session. Please try again.');
          setRedirectingToStripe(false);
          setCheckoutLoading(false);
        }
      } else {
        navigate(`/checkout/success?session_id=cod_${orderId}`);
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string; error?: string } } };
      toast.error(axiosErr.response?.data?.message || axiosErr.response?.data?.error || 'Checkout failed');
      setRedirectingToStripe(false);
      setCheckoutLoading(false);
    }
  };

  const isAddressMissing = Boolean(user && addresses.length > 0 && !selectedAddressId);

  return (
    <div className="container cart-page">
      <div className="flex items-center gap-md" style={{ marginBottom: '24px' }}>
        <button type="button" className="btn-back hide-desktop" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <h1 className="cart-title" style={{ margin: 0 }}>
          Checkout
        </h1>
      </div>
      <div className="cart-layout">
        {/* Left column: Address and Payment */}
        <div className="checkout-details">
          <div className="checkout-section">
            <h2 className="checkout-section-title">1. Shipping Address</h2>
            {user && addresses.length > 0 ? (
              <div className="checkout-address-grid">
                {addresses.map((a: ShippingAddress) => (
                  <button
                    key={a._id}
                    type="button"
                    onClick={() => a._id && setSelectedAddressId(a._id)}
                    aria-pressed={selectedAddressId === a._id}
                    className={`checkout-address-card${selectedAddressId === a._id ? ' selected' : ''}`}
                    style={{ textAlign: 'left', width: '100%' }}
                  >
                    <div className="checkout-address-street">{a.street}</div>
                    <div className="checkout-address-detail">
                      {a.city}, {a.state} {a.zipcode}
                    </div>
                    <div className="checkout-address-detail">{a.country}</div>
                    <div className="checkout-address-detail" style={{ marginTop: '8px' }}>
                      {a.phone}
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="checkout-guest-form">
                {!user && (
                  <p className="checkout-guest-banner">
                    Checking out as a guest.{' '}
                    <Link to="/auth/login">Sign in</Link> to use saved addresses.
                  </p>
                )}
                <div className="checkout-guest-grid">
                  <div className="input-group">
                    <label htmlFor="guest-name" className="label">Full Name *</label>
                    <input
                      id="guest-name"
                      className="input"
                      type="text"
                      value={guestAddress.userName}
                      onChange={(e) => setGuestAddress({ ...guestAddress, userName: e.target.value })}
                    />
                  </div>
                  <div className="input-group">
                    <label htmlFor="guest-email" className="label">Email Address *</label>
                    <input
                      id="guest-email"
                      className="input"
                      type="email"
                      value={guestAddress.email}
                      onChange={(e) => setGuestAddress({ ...guestAddress, email: e.target.value })}
                    />
                  </div>
                  <div className="input-group">
                    <label htmlFor="guest-phone" className="label">Phone Number *</label>
                    <input
                      id="guest-phone"
                      className="input"
                      type="tel"
                      value={guestAddress.phone}
                      onChange={(e) => setGuestAddress({ ...guestAddress, phone: e.target.value })}
                    />
                  </div>
                  <div className="input-group">
                    <label htmlFor="guest-street" className="label">Street Address *</label>
                    <input
                      id="guest-street"
                      className="input"
                      type="text"
                      value={guestAddress.street}
                      onChange={(e) => setGuestAddress({ ...guestAddress, street: e.target.value })}
                    />
                  </div>
                  <div className="input-group">
                    <label htmlFor="guest-city" className="label">City *</label>
                    <input
                      id="guest-city"
                      className="input"
                      type="text"
                      value={guestAddress.city}
                      onChange={(e) => setGuestAddress({ ...guestAddress, city: e.target.value })}
                    />
                  </div>
                  <div className="input-group">
                    <label htmlFor="guest-state" className="label">State/Province</label>
                    <input
                      id="guest-state"
                      className="input"
                      type="text"
                      value={guestAddress.state}
                      onChange={(e) => setGuestAddress({ ...guestAddress, state: e.target.value })}
                    />
                  </div>
                  <div className="input-group">
                    <label htmlFor="guest-country" className="label">Country *</label>
                    <input
                      id="guest-country"
                      className="input"
                      type="text"
                      value={guestAddress.country}
                      onChange={(e) => setGuestAddress({ ...guestAddress, country: e.target.value })}
                    />
                  </div>
                  <div className="input-group">
                    <label htmlFor="guest-zip" className="label">Zip/Postal Code</label>
                    <input
                      id="guest-zip"
                      className="input"
                      type="text"
                      value={guestAddress.zipcode}
                      onChange={(e) => setGuestAddress({ ...guestAddress, zipcode: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="checkout-section">
            <h2 className="checkout-section-title">2. Payment Method</h2>
            <div className="checkout-payment-options">
              <label className={`checkout-payment-option${paymentMethod === 'Stripe' ? ' selected' : ''}`}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="Stripe"
                  checked={paymentMethod === 'Stripe'}
                  onChange={() => setPaymentMethod('Stripe')}
                />
                <span className="checkout-payment-label">
                  Credit Card{' '}
                  <span style={{ fontSize: '0.8rem', color: 'var(--color-gray-500)', fontWeight: 400 }}>
                    (Stripe)
                  </span>
                </span>
              </label>

              <label className={`checkout-payment-option${paymentMethod === 'COD' ? ' selected' : ''}`}>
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
            {cart.products.map((item: CartItem) => (
              <div key={String(item.productVariantStockId)} className="checkout-item">
                <img src={item.productImage} alt={item.productName} className="checkout-item-image" />
                <div className="checkout-item-info">
                  <div className="checkout-item-name">{item.productName}</div>
                  <div className="checkout-item-meta">
                    {item.colorName} | {item.sizeName} | Qty: {item.quantityOrderedByUser}
                  </div>
                </div>
                <div className="checkout-item-price">
                  ${(item.variantPrice * item.quantityOrderedByUser).toFixed(2)}
                </div>
              </div>
            ))}
          </div>

          <hr className="divider" />

          <div className="summary-row">
            <span>Subtotal</span>
            <span className="summary-value tabular-nums">${subtotal.toFixed(2)}</span>
          </div>
          <div className="summary-row">
            <span>Shipping</span>
            <span className="summary-free">Complimentary</span>
          </div>
          {discountAmount > 0 && (
            <div className="summary-row discount">
              <span>Discount ({couponCode})</span>
              <span className="tabular-nums">-${discountAmount.toFixed(2)}</span>
            </div>
          )}
          <hr className="divider cart-summary-divider" />
          <div className="summary-row summary-row-total">
            <span>Total</span>
            <span className="tabular-nums">${total.toFixed(2)}</span>
          </div>

          {/* Coupon Section */}
          <div className="checkout-coupon-area">
            {!couponApplied ? (
              <div className="checkout-coupon-row">
                <div className="checkout-coupon-input-wrapper">
                  <Tag size={16} className="checkout-coupon-icon" aria-hidden="true" />
                  <input
                    type="text"
                    className="checkout-coupon-input"
                    aria-label="Promo code"
                    placeholder="Promo code"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void handleApplyCoupon();
                    }}
                  />
                  {couponLoading && (
                    <Loader2
                      size={16}
                      className="spinner checkout-coupon-spinner"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-primary checkout-coupon-apply"
                  onClick={() => void handleApplyCoupon()}
                  disabled={couponLoading || !couponCode}
                >
                  {couponLoading ? '...' : 'Apply'}
                </button>
              </div>
            ) : (
              <div className="checkout-coupon-applied">
                <div className="checkout-coupon-applied-left">
                  <Tag size={16} aria-hidden="true" />
                  <div>
                    <strong>{couponDetails?.code}</strong>
                    <span className="checkout-coupon-applied-badge">Applied</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="checkout-coupon-remove"
                  onClick={handleRemoveCoupon}
                  aria-label="Remove coupon"
                  title="Remove coupon"
                >
                  <X size={16} />
                </button>
              </div>
            )}
            {couponError && <p className="checkout-coupon-error" role="alert">{couponError}</p>}
          </div>

          <button
            type="button"
            className="btn btn-primary checkout-pay-btn"
            onClick={() => void handleCheckout()}
            disabled={checkoutLoading || redirectingToStripe || isAddressMissing}
          >
            {redirectingToStripe ? (
              <>
                <Loader2 size={18} className="spinner" aria-hidden="true" /> Redirecting to Stripe...
              </>
            ) : checkoutLoading ? (
              <>
                <Loader2 size={18} className="spinner" aria-hidden="true" /> Processing...
              </>
            ) : paymentMethod === 'COD' ? (
              `Place Order ($${total.toFixed(2)})`
            ) : (
              `Pay $${total.toFixed(2)}`
            )}
          </button>

          {paymentMethod === 'Stripe' && (
            <p className="checkout-secure-note">
              <ShieldCheck size={14} aria-hidden="true" />
              Secure payment via Stripe
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Checkout;
