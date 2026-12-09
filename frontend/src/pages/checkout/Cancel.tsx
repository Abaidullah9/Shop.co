import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { XCircle, ShoppingBag, ArrowLeft } from 'lucide-react';
import api from '../../services/api';
import './Checkout.css';

const Cancel = () => {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('order_id');

  useEffect(() => {
    if (orderId) {
      api.patch(`/orders/${orderId}/cancel?abandon=true`).catch(() => {
        // Ignore cleanup failure for abandoned order
      });
    }
  }, [orderId]);

  return (
    <div className="container checkout-result-page">
      <div className="card checkout-result-card">
        <div className="checkout-result-icon error">
          <XCircle size={42} aria-hidden="true" />
        </div>

        <h1 className="checkout-result-title">Payment Canceled</h1>

        <p className="checkout-result-desc">
          Your payment was canceled before completion. Your items remain saved in your bag whenever you are ready to try again.
        </p>

        <div className="checkout-result-actions">
          <Link to="/cart" className="btn btn-primary">
            <ArrowLeft size={17} aria-hidden="true" /> Return to Bag
          </Link>
          <Link to="/shop" className="btn btn-outline">
            <ShoppingBag size={17} aria-hidden="true" /> Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Cancel;
