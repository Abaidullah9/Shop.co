import { useState, useEffect } from 'react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useAddress } from '../../context/AddressContext';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../../services/api';
import '../Cart.css'; // Reusing cart styles for layout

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

  if (cartLoading || authLoading) {
    return <div className="container" style={{ padding: '100px 0', textAlign: 'center' }}>Loading checkout...</div>;
  }

  if (!user) {
    return (
      <div className="container" style={{ padding: '100px 0', textAlign: 'center' }}>
        <h2>Please log in</h2>
        <p>You must be logged in to proceed to checkout.</p>
        <Link to="/auth/login" className="btn btn-primary" style={{ marginTop: '20px' }}>Log In</Link>
      </div>
    );
  }

  if (!cart || !cart.products || cart.products.length === 0) {
    return (
      <div className="container" style={{ padding: '100px 0', textAlign: 'center' }}>
        <h2>Your cart is empty</h2>
        <p>Please add items to your cart before checking out.</p>
        <Link to="/shop" className="btn btn-primary" style={{ marginTop: '20px' }}>Continue Shopping</Link>
      </div>
    );
  }

  const subtotal = cart.products.reduce((sum: number, item: any) => {
    return sum + (item.variantPrice * item.quantityOrderedByUser);
  }, 0);

  const deliveryFee = 0;
  const total = subtotal + deliveryFee - discountAmount;

  const handleApplyCoupon = async () => {
    if (!couponCode) return;
    try {
      const res = await api.post('/coupons/validate', { couponCode, cartSubtotal: subtotal });
      setDiscountAmount(res.data.data.totalDiscount || 0);
      setCouponError('');
    } catch (err: any) {
      setDiscountAmount(0);
      setCouponError(err.response?.data?.message || 'Invalid coupon');
    }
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
        couponCode: couponCode || undefined
      };
      
      const orderRes = await api.post('/orders', orderPayload);
      const orderId = orderRes.data.data._id;
      
      if (paymentMethod === 'Stripe') {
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
      <h1 className="cart-title">Checkout</h1>
      <div className="cart-layout">
        
        {/* Left column: Address and Payment */}
        <div className="checkout-details" style={{ flex: 2 }}>
          <div style={{ marginBottom: '40px' }}>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '20px' }}>1. Shipping Address</h2>
            {addresses.length > 0 ? (
              <div style={{ display: 'grid', gap: '16px', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))' }}>
                {addresses.map((a: any) => (
                  <div 
                    key={a._id} 
                    onClick={() => setSelectedAddressId(a._id)}
                    style={{
                      border: selectedAddressId === a._id ? '2px solid var(--color-black)' : '1px solid var(--color-gray-300)',
                      borderRadius: '16px', padding: '20px', cursor: 'pointer',
                      backgroundColor: selectedAddressId === a._id ? '#fafafa' : '#fff'
                    }}
                  >
                    <div style={{ fontWeight: 600, marginBottom: '8px' }}>{a.street}</div>
                    <div style={{ color: 'var(--color-gray-500)', fontSize: '0.9rem' }}>{a.city}, {a.state} {a.zipcode}</div>
                    <div style={{ color: 'var(--color-gray-500)', fontSize: '0.9rem' }}>{a.country}</div>
                    <div style={{ color: 'var(--color-gray-500)', fontSize: '0.9rem', marginTop: '8px' }}>{a.phone}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ padding: '24px', backgroundColor: '#f9fafb', borderRadius: '16px', border: '1px dashed #d1d5db' }}>
                <p style={{ marginBottom: '16px', color: '#4b5563' }}>You don't have any saved shipping addresses.</p>
                <Link to="/profile/addresses" className="btn btn-outline">Add Address</Link>
              </div>
            )}
          </div>

          <div>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '20px' }}>2. Payment Method</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <label 
                style={{
                  display: 'flex', alignItems: 'center', gap: '12px',
                  border: paymentMethod === 'Stripe' ? '2px solid var(--color-black)' : '1px solid var(--color-gray-300)',
                  borderRadius: '16px', padding: '20px', cursor: 'pointer',
                  backgroundColor: paymentMethod === 'Stripe' ? '#fafafa' : '#fff'
                }}
              >
                <input 
                  type="radio" 
                  name="paymentMethod" 
                  value="Stripe" 
                  checked={paymentMethod === 'Stripe'} 
                  onChange={() => setPaymentMethod('Stripe')} 
                  style={{ width: '20px', height: '20px' }}
                />
                <span style={{ fontWeight: 600, fontSize: '1.1rem' }}>Credit Card (Stripe)</span>
              </label>

              <label 
                style={{
                  display: 'flex', alignItems: 'center', gap: '12px',
                  border: paymentMethod === 'COD' ? '2px solid var(--color-black)' : '1px solid var(--color-gray-300)',
                  borderRadius: '16px', padding: '20px', cursor: 'pointer',
                  backgroundColor: paymentMethod === 'COD' ? '#fafafa' : '#fff'
                }}
              >
                <input 
                  type="radio" 
                  name="paymentMethod" 
                  value="COD" 
                  checked={paymentMethod === 'COD'} 
                  onChange={() => setPaymentMethod('COD')} 
                  style={{ width: '20px', height: '20px' }}
                />
                <span style={{ fontWeight: 600, fontSize: '1.1rem' }}>Cash on Delivery (COD)</span>
              </label>
            </div>
          </div>
        </div>

        {/* Right column: Order Summary */}
        <div className="cart-summary" style={{ flex: 1, border: '1px solid var(--color-gray-100)', borderRadius: '20px', padding: '24px', height: 'fit-content' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '24px' }}>Order Summary</h2>
          
          <div className="checkout-items" style={{ marginBottom: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {cart.products.map((item: any) => (
              <div key={item.productVariantStockId} style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <img src={item.productImage} alt={item.productName} style={{ width: '64px', height: '64px', objectFit: 'cover', borderRadius: '8px' }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{item.productName}</div>
                  <div style={{ color: 'var(--color-gray-500)', fontSize: '0.85rem' }}>{item.colorName} | {item.sizeName} | Qty: {item.quantityOrderedByUser}</div>
                </div>
                <div style={{ fontWeight: 700 }}>${(item.variantPrice * item.quantityOrderedByUser).toFixed(2)}</div>
              </div>
            ))}
          </div>

          <hr className="divider" style={{ margin: '24px 0' }} />

          <div className="summary-row" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', color: 'var(--color-gray-500)', fontSize: '1.1rem' }}>
            <span className="summary-label">Subtotal</span>
            <span className="summary-value" style={{ color: 'var(--color-black)', fontWeight: 700 }}>${subtotal.toFixed(2)}</span>
          </div>
          {deliveryFee > 0 && (
            <div className="summary-row" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', color: 'var(--color-gray-500)', fontSize: '1.1rem' }}>
              <span className="summary-label">Delivery Fee</span>
              <span className="summary-value" style={{ color: 'var(--color-black)', fontWeight: 700 }}>${deliveryFee.toFixed(2)}</span>
            </div>
          )}
          {discountAmount > 0 && (
            <div className="summary-row" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', color: '#10b981', fontSize: '1.1rem' }}>
              <span className="summary-label">Discount</span>
              <span className="summary-value" style={{ fontWeight: 700 }}>-${discountAmount.toFixed(2)}</span>
            </div>
          )}
          <hr className="divider" style={{ margin: '24px 0' }} />
          <div className="summary-row" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
            <span className="summary-label" style={{ color: 'var(--color-black)', fontSize: '1.25rem', fontWeight: 600 }}>Total</span>
            <span className="summary-value" style={{ fontSize: '1.5rem', fontWeight: 700 }}>${Math.max(0, total).toFixed(2)}</span>
          </div>

          <div style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input 
                type="text" 
                className="input" 
                placeholder="Promo code" 
                value={couponCode} 
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                style={{ flex: 1, backgroundColor: '#F0EEED', border: 'none', borderRadius: '62px', padding: '12px 16px' }}
              />
              <button className="btn btn-primary" style={{ borderRadius: '62px', padding: '12px 24px' }} onClick={handleApplyCoupon}>Apply</button>
            </div>
            {couponError && <p style={{ color: '#ef4444', fontSize: '0.875rem', marginTop: '8px', paddingLeft: '16px' }}>{couponError}</p>}
          </div>
          
          <button
            className="btn btn-primary"
            style={{ width: '100%', padding: '16px', borderRadius: '62px', fontSize: '1.125rem' }}
            onClick={handleCheckout}
            disabled={checkoutLoading || (!selectedAddressId && !!user)}
          >
            {checkoutLoading ? 'Processing...' : `Pay $${Math.max(0, total).toFixed(2)}`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
