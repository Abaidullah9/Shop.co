import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle, PackageSearch } from 'lucide-react';
import { useCart } from '../../context/CartContext';

const Success = () => {
  const { fetchCart } = useCart();
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id');

  useEffect(() => {
    if (sessionId) {
      fetchCart();
    }
  }, [sessionId, fetchCart]);

  return (
    <div className="container" style={{ minHeight: '70vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 0' }}>
      
      {/* Celebration Confetti (CSS Animated) */}
      <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', overflow: 'hidden', pointerEvents: 'none', zIndex: -1 }}>
        <div style={{ position: 'absolute', top: '-10%', left: '20%', width: '10px', height: '10px', background: '#facc15', animation: 'confetti-fall 3s ease-out forwards' }}></div>
        <div style={{ position: 'absolute', top: '-10%', left: '40%', width: '10px', height: '10px', background: '#3b82f6', animation: 'confetti-fall 3.5s ease-out 0.2s forwards' }}></div>
        <div style={{ position: 'absolute', top: '-10%', left: '60%', width: '10px', height: '10px', background: '#ef4444', animation: 'confetti-fall 4s ease-out 0.5s forwards' }}></div>
        <div style={{ position: 'absolute', top: '-10%', left: '80%', width: '10px', height: '10px', background: '#10b981', animation: 'confetti-fall 3.2s ease-out 0.1s forwards' }}></div>
      </div>

      <div className="card" style={{ maxWidth: '560px', width: '100%', textAlign: 'center', padding: '64px 32px', animation: 'scaleIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)' }}>
        
        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '96px', height: '96px', background: '#ecfdf5', borderRadius: '50%', marginBottom: '32px' }}>
          <CheckCircle size={48} color="#059669" />
        </div>
        
        <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '2.5rem', marginBottom: '16px', letterSpacing: '-0.02em' }}>
          Payment Successful!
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
