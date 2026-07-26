
import { useCart } from '../context/CartContext';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Minus, Plus } from 'lucide-react';
import './Cart.css';

const Cart = () => {
  const { cart, loading, updateQuantity, removeItem } = useCart();
  const navigate = useNavigate();

  if (loading) return <div className="container" style={{ padding: '100px 0', textAlign: 'center' }}>Loading your cart...</div>;
  
  if (!cart || !cart.products || cart.products.length === 0) {
    return (
      <div className="container empty-cart">
        <h2>Your cart is empty</h2>
        <p>Looks like you haven't added anything to your cart yet.</p>
        <Link to="/shop" className="btn btn-primary" style={{ marginTop: '20px' }}>Continue Shopping</Link>
      </div>
    );
  }

  // Calculate totals from cart items
  const subtotal = cart.products.reduce((sum: number, item: any) => {
    return sum + (item.variantPrice * item.quantityOrderedByUser);
  }, 0);

  const deliveryFee = 0;
  const total = subtotal + deliveryFee;

  return (
    <div className="container cart-page">
      <div className="flex items-center gap-md" style={{ marginBottom: '24px' }}>
        <button className="btn btn-outline hide-desktop" style={{ padding: '8px 12px', minHeight: 'auto', borderRadius: '8px' }} onClick={() => navigate(-1)} aria-label="Go back">
          ←
        </button>
        <h1 className="cart-title" style={{ margin: 0 }}>Your cart</h1>
      </div>
      <div className="cart-layout">
        <div className="cart-items-list">
          {cart.products.map((item: any) => (
            <div key={item.productVariantStockId} className="cart-item">
              <img
                src={item.productImage}
                alt={item.productName}
                className="cart-item-image"
              />
              <div className="cart-item-details">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="cart-item-name" style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>{item.productName}</h3>
                    <p className="cart-item-attribute" style={{ color: 'var(--color-gray-500)', margin: '4px 0' }}>Size: <span style={{ color: 'var(--color-gray-500)' }}>{item.sizeName}</span></p>
                    <p className="cart-item-attribute" style={{ color: 'var(--color-gray-500)', margin: '4px 0' }}>Color: <span style={{ color: 'var(--color-gray-500)' }}>{item.colorName}</span></p>
                  </div>
                  <button className="cart-item-remove" onClick={() => removeItem(item.productVariantStockId)} style={{ color: 'var(--color-red)', background: 'transparent', border: 'none', cursor: 'pointer' }}>
                    <Trash2 size={24} />
                  </button>
                </div>
                <div className="flex justify-between items-center" style={{ marginTop: 'auto' }}>
                  <span className="cart-item-price" style={{ fontSize: '1.5rem', fontWeight: 700 }}>${Number(item.variantPrice).toFixed(3)}</span>
                  <div className="cart-quantity-controls flex items-center justify-between" style={{ backgroundColor: '#F0EEED', borderRadius: '62px', padding: '8px 16px', width: '120px' }}>
                    <button onClick={() => updateQuantity(item.productVariantStockId, item.quantityOrderedByUser - 1)} disabled={item.quantityOrderedByUser <= 1} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}>
                      <Minus size={16} />
                    </button>
                    <span style={{ fontWeight: 500 }}>{item.quantityOrderedByUser}</span>
                    <button onClick={() => updateQuantity(item.productVariantStockId, item.quantityOrderedByUser + 1)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}>
                      <Plus size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="cart-summary" style={{ border: '1px solid var(--color-gray-100)', borderRadius: '20px', padding: '24px', height: 'fit-content' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '24px' }}>Order Summary</h2>
          <div className="summary-row" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', color: 'var(--color-gray-500)', fontSize: '1.25rem' }}>
            <span className="summary-label">Subtotal</span>
            <span className="summary-value" style={{ color: 'var(--color-black)', fontWeight: 700 }}>${subtotal.toFixed(3)}</span>
          </div>
          {deliveryFee > 0 && (
            <div className="summary-row" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px', color: 'var(--color-gray-500)', fontSize: '1.25rem' }}>
              <span className="summary-label">Delivery Fee</span>
              <span className="summary-value" style={{ color: 'var(--color-black)', fontWeight: 700 }}>${deliveryFee.toFixed(3)}</span>
            </div>
          )}
          <hr className="divider" style={{ margin: '24px 0' }} />
          <div className="summary-row" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
            <span className="summary-label" style={{ color: 'var(--color-black)', fontSize: '1.25rem' }}>Total</span>
            <span className="summary-value" style={{ fontSize: '1.5rem', fontWeight: 700 }}>${Math.max(0, total).toFixed(3)}</span>
          </div>

          <Link
            to="/checkout"
            className="btn btn-primary"
            style={{ width: '100%', padding: '16px', borderRadius: '62px', fontSize: '1.125rem', display: 'flex', justifyContent: 'center' }}
          >
            Proceed to Checkout →
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Cart;
