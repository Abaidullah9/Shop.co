import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Minus, Plus, ShoppingBag, ArrowRight } from 'lucide-react';
import { toast } from 'react-hot-toast';
import type { CartItem } from '@shared/types';
import { useCart } from '../context/CartContext';
import './Cart.css';

const Cart = () => {
  const { cart, loading, updateQuantity, removeItem } = useCart();
  const navigate = useNavigate();
  const [busyId, setBusyId] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="container cart-page" aria-busy="true" aria-label="Loading shopping bag">
        <div className="skeleton cart-skeleton-title" />
        <div className="cart-layout">
          <div className="cart-items-list">
            <div className="skeleton cart-skeleton-row" />
            <div className="skeleton cart-skeleton-row" />
          </div>
          <div className="cart-summary">
            <div className="skeleton cart-skeleton-summary" />
          </div>
        </div>
      </div>
    );
  }

  if (!cart || !cart.products || cart.products.length === 0) {
    return (
      <div className="container empty-state">
        <div className="empty-state-icon">
          <ShoppingBag size={32} aria-hidden="true" />
        </div>
        <h2>Your shopping bag is empty</h2>
        <p>Explore our latest arrivals and add items you love to your bag.</p>
        <Link to="/shop" className="btn btn-primary">
          Explore Catalog <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    );
  }

  const subtotal = cart.products.reduce(
    (sum: number, item: CartItem) => sum + item.variantPrice * item.quantityOrderedByUser,
    0
  );

  const handleQtyChange = async (variantId: string, nextQty: number) => {
    if (nextQty < 1) return;
    setBusyId(variantId);
    try {
      await updateQuantity(variantId, nextQty);
    } catch {
      toast.error('Could not update quantity');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (variantId: string) => {
    setBusyId(variantId);
    try {
      await removeItem(variantId);
      toast.success('Item removed from bag');
    } catch {
      toast.error('Could not remove item');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="container cart-page">
      <div className="cart-header">
        <button type="button" className="btn-back hide-desktop" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <h1 className="cart-title">Shopping Bag</h1>
      </div>

      <div className="cart-layout">
        <div className="cart-items-list">
          {cart.products.map((item: CartItem) => {
            const variantId = String(item.productVariantStockId);
            const productId =
              typeof item.productId === 'object' && item.productId !== null
                ? item.productId._id
                : String(item.productId || '');
            const isBusy = busyId === variantId;

            return (
              <article key={variantId} className={`cart-item${isBusy ? ' is-busy' : ''}`}>
                <Link to={productId ? `/shop/${productId}` : '/shop'} className="cart-item-image-link">
                  <img src={item.productImage} alt={item.productName} className="cart-item-image" />
                </Link>

                <div className="cart-item-details">
                  <div className="cart-item-top">
                    <div>
                      <Link to={productId ? `/shop/${productId}` : '/shop'} className="cart-item-name">
                        {item.productName}
                      </Link>
                      <p className="cart-item-meta">
                        Size: <span>{item.sizeName}</span> · Color: <span>{item.colorName}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      className="cart-item-remove"
                      disabled={isBusy}
                      aria-label={`Remove ${item.productName} from bag`}
                      onClick={() => void handleRemove(variantId)}
                    >
                      <Trash2 size={18} aria-hidden="true" />
                    </button>
                  </div>

                  <div className="cart-item-bottom">
                    <span className="cart-item-price tabular-nums">
                      ${Number(item.variantPrice * item.quantityOrderedByUser).toFixed(2)}
                    </span>
                    <div className="cart-quantity-controls">
                      <button
                        type="button"
                        aria-label={`Decrease quantity for ${item.productName}`}
                        onClick={() => void handleQtyChange(variantId, item.quantityOrderedByUser - 1)}
                        disabled={isBusy || item.quantityOrderedByUser <= 1}
                      >
                        <Minus size={15} aria-hidden="true" />
                      </button>
                      <span className="tabular-nums">{item.quantityOrderedByUser}</span>
                      <button
                        type="button"
                        aria-label={`Increase quantity for ${item.productName}`}
                        onClick={() => void handleQtyChange(variantId, item.quantityOrderedByUser + 1)}
                        disabled={isBusy}
                      >
                        <Plus size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <aside className="cart-summary" aria-label="Order summary">
          <h2>Order Summary</h2>
          <div className="summary-row">
            <span>Subtotal</span>
            <span className="summary-value tabular-nums">${subtotal.toFixed(2)}</span>
          </div>
          <div className="summary-row">
            <span>Shipping</span>
            <span className="summary-free">Complimentary</span>
          </div>
          <hr className="divider cart-summary-divider" />
          <div className="summary-row summary-row-total">
            <span>Total</span>
            <span className="tabular-nums">${Math.max(0, subtotal).toFixed(2)}</span>
          </div>

          <Link to="/checkout" className="btn btn-primary cart-checkout-btn">
            Proceed to Checkout <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </aside>
      </div>
    </div>
  );
};

export default Cart;
