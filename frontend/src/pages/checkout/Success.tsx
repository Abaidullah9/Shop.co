import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle, PackageSearch, XCircle, Loader2 } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import api from '../../services/api';

const Success = () => {
  const { fetchCart } = useCart();
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id');

  const [verifying, setVerifying] = useState(true);
  const [verified, setVerified] = useState(false);
  const [verifyError, setVerifyError] = useState('');

  useEffect(() => {
    if (!sessionId) {
      // No session ID — COD order
      setVerifying(false);
      setVerified(true);
      fetchCart();
      return;
    }

    const verifySession = async () => {
      try {
        // Call backend to verify the Stripe session
        await api.get(`/payments/session/${sessionId}`);
        setVerified(true);
      } catch (err: any) {
        // If the webhook hasn't processed yet, retry after a short delay
        if (err.response?.status === 404) {
          try {
            await new Promise(resolve => setTimeout(resolve, 3000));
            await api.get(`/payments/session/${sessionId}`);
            setVerified(true);
          } catch (retryErr: any) {
            setVerifyError(retryErr.response?.data?.message || 'Could not verify payment. Please contact support.');
          }
        } else {
          setVerifyError(err.response?.data?.message || 'Could not verify payment.');
        }
      } finally {
        setVerifying(false);
        fetchCart();
      }
    };

    verifySession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  // If verifying, show loading
  if (verifying) {
    return (
      <div className="container" style={{ minHeight: '70vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 0' }}>
        <div className="card" style={{ maxWidth: '560px', width: '100%', textAlign: 'center', padding: '64px 32px' }}>
          <Loader2 size={48} className="spinner" style={{ color: 'var(--color-gray-500)', margin: '0 auto 32px' }} />
          <h2 style={{ fontFamily: 'var(--font-body)', fontSize: '1.5rem', marginBottom: '12px' }}>
            Verifying your payment...
          </h2>
          <p style={{ color: 'var(--color-gray-500)' }}>
            Please wait a moment while we confirm your transaction.
          </p>
        </div>
      </div>
    );
  }

  // If verification failed
  if (!verified && verifyError) {
    return (
      <div className="container" style={{ minHeight: '70vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 0' }}>

        <div className="card" style={{ maxWidth: '560px', width: '100%', textAlign: 'center', padding: '64px 32px', animation: 'scaleIn 0.4s ease-out' }}>

          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '96px', height: '96px', background: '#fef2f2', borderRadius: '50%', marginBottom: '32px' }}>
            <XCircle size={48} color="#dc2626" />
          </div>

          <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '2.5rem', marginBottom: '16px', letterSpacing: '-0.02em' }}>
            Verification Needed
          </h1>

          <p style={{ color: 'var(--color-gray-500)', fontSize: '1.1rem', marginBottom: '40px', lineHeight: 1.6 }}>
            {verifyError}
          </p>

          <div className="flex justify-center gap-md" style={{ flexWrap: 'wrap' }}>
            <Link to="/profile/orders" className="btn btn-primary" style={{ padding: '16px 32px' }}>
              <PackageSearch size={18} /> View Orders
            </Link>
            <Link to="/shop" className="btn btn-outline" style={{ padding: '16px 32px' }}>
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Successful
  return (
    <div className="container" style={{ minHeight: '70vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 0' }}>

      {/* Celebration Confetti */}
      <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', overflow: 'hidden', pointerEvents: 'none', zIndex: -1 }}>
        <div style={{ position: 'absolute', top: '-10%', left: '12%', width: '10px', height: '10px', background: '#facc15', borderRadius: '50%', animation: 'confetti-fall 3s ease-out forwards' }}></div>
        <div style={{ position: 'absolute', top: '-10%', left: '30%', width: '8px', height: '8px', background: '#3b82f6', borderRadius: '50%', animation: 'confetti-fall 3.5s ease-out 0.2s forwards' }}></div>
        <div style={{ position: 'absolute', top: '-10%', left: '50%', width: '12px', height: '12px', background: '#ef4444', borderRadius: '50%', animation: 'confetti-fall 4s ease-out 0.5s forwards' }}></div>
        <div style={{ position: 'absolute', top: '-10%', left: '70%', width: '6px', height: '6px', background: '#10b981', borderRadius: '50%', animation: 'confetti-fall 3.2s ease-out 0.1s forwards' }}></div>
        <div style={{ position: 'absolute', top: '-10%', left: '88%', width: '10px', height: '10px', background: '#a855f7', borderRadius: '50%', animation: 'confetti-fall 3.8s ease-out 0.3s forwards' }}></div>
      </div>

      <div className="card" style={{ maxWidth: '560px', width: '100%', textAlign: 'center', padding: '64px 32px', animation: 'scaleIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)' }}>

        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '96px', height: '96px', background: '#ecfdf5', borderRadius: '50%', marginBottom: '32px' }}>
          <CheckCircle size={48} color="#059669" />
        </div>

        <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '2.5rem', marginBottom: '16px', letterSpacing: '-0.02em' }}>
          {sessionId ? 'Payment Successful!' : 'Order Successful!'}
        </h1>

        <p style={{ color: 'var(--color-gray-500)', fontSize: '1.1rem', marginBottom: '40px', lineHeight: 1.6 }}>
          Thank you for your order. We are currently processing it and will send you a confirmation email shortly.
        </p>

        <div className="flex justify-center gap-md" style={{ flexWrap: 'wrap' }}>
          <Link to="/profile/orders" className="btn btn-primary" style={{ padding: '16px 32px' }}>
            <PackageSearch size={18} /> View Orders
          </Link>
          <Link to="/shop" className="btn btn-outline" style={{ padding: '16px 32px' }}>
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Success;
