import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, PackageSearch, XCircle, Loader2, ShoppingBag } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import './Checkout.css';

const Success = () => {
  const { fetchCart } = useCart();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const isCodOrder = !sessionId || sessionId.startsWith('cod_');

  const [verifying, setVerifying] = useState(true);
  const [verified, setVerified] = useState(false);
  const [verifyError, setVerifyError] = useState('');

  useEffect(() => {
    let cancelled = false;

    if (!sessionId) {
      setVerifying(false);
      setVerified(true);
      void fetchCart();
      return;
    }

    const verifySession = async () => {
      try {
        await api.get(`/payments/session/${encodeURIComponent(sessionId)}`);
        if (!cancelled) setVerified(true);
      } catch (err: unknown) {
        const axiosErr = err as { response?: { status?: number; data?: { message?: string } } };
        if (axiosErr.response?.status === 404 && !isCodOrder) {
          await new Promise((resolve) => setTimeout(resolve, 3000));
          if (cancelled) return;
          try {
            await api.get(`/payments/session/${encodeURIComponent(sessionId)}`);
            if (!cancelled) setVerified(true);
          } catch (retryErr: unknown) {
            const retryAxiosErr = retryErr as { response?: { data?: { message?: string } } };
            if (!cancelled) {
              setVerifyError(
                retryAxiosErr.response?.data?.message || 'Could not verify payment. Please contact support.'
              );
            }
          }
        } else if (!cancelled) {
          setVerifyError(axiosErr.response?.data?.message || 'Could not verify order.');
        }
      } finally {
        if (!cancelled) {
          setVerifying(false);
          void fetchCart();
        }
      }
    };

    void verifySession();

    return () => {
      cancelled = true;
    };
  }, [sessionId, isCodOrder, fetchCart]);

  if (verifying) {
    return (
      <div className="container checkout-result-page">
        <div className="card checkout-result-card">
          <Loader2 size={42} className="spinner" aria-hidden="true" style={{ margin: '0 auto 24px', color: 'var(--color-ink)' }} />
          <h1 className="checkout-result-title">
            {isCodOrder ? 'Confirming Order...' : 'Verifying Payment...'}
          </h1>
          <p className="checkout-result-desc">
            Please wait a moment while we confirm your order details.
          </p>
        </div>
      </div>
    );
  }

  if (!verified && verifyError) {
    return (
      <div className="container checkout-result-page">
        <div className="card checkout-result-card">
          <div className="checkout-result-icon error">
            <XCircle size={42} aria-hidden="true" />
          </div>
          <h1 className="checkout-result-title">Verification Needed</h1>
          <p className="checkout-result-desc">{verifyError}</p>
          <div className="checkout-result-actions">
            {user && (
              <Link to="/profile/orders" className="btn btn-primary">
                <PackageSearch size={17} aria-hidden="true" /> View Orders
              </Link>
            )}
            <Link to="/shop" className="btn btn-outline">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container checkout-result-page">
      <div className="card checkout-result-card">
        <div className="checkout-result-icon success">
          <CheckCircle2 size={42} aria-hidden="true" />
        </div>

        <h1 className="checkout-result-title">
          {isCodOrder ? 'Order Confirmed' : 'Payment Successful'}
        </h1>

        <p className="checkout-result-desc">
          Thank you for shopping with SHOP.CO. We are preparing your order and will send updates to your email shortly.
        </p>

        <div className="checkout-result-actions">
          {user ? (
            <Link to="/profile/orders" className="btn btn-primary">
              <PackageSearch size={17} aria-hidden="true" /> View Order History
            </Link>
          ) : (
            <Link to="/shop" className="btn btn-primary">
              <ShoppingBag size={17} aria-hidden="true" /> Continue Shopping
            </Link>
          )}
          {user && (
            <Link to="/shop" className="btn btn-outline">
              Continue Shopping
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default Success;
