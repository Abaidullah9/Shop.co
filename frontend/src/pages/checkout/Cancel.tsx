import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { XCircle, ShoppingBag, ArrowLeft } from 'lucide-react';
import api from '../../services/api';

const Cancel = () => {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('order_id');

  useEffect(() => {
    if (orderId) {
      api.patch(`/orders/${orderId}/cancel?abandon=true`).catch((err) => {
        console.error("Failed to abandon order", err);
      });
    }
  }, [orderId]);

  return (
    <div className="container" style={{ minHeight: '70vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 0' }}>
      
      <div className="card" style={{ maxWidth: '560px', width: '100%', textAlign: 'center', padding: '64px 32px', animation: 'scaleIn 0.4s ease-out' }}>
        
        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '96px', height: '96px', background: '#fef2f2', borderRadius: '50%', marginBottom: '32px', animation: 'shake 0.5s ease-out 0.4s' }}>
          <XCircle size={48} color="#dc2626" />
        </div>
        
        <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '2.5rem', marginBottom: '16px', letterSpacing: '-0.02em' }}>
          Payment Canceled
        </h1>
        
        <p style={{ color: 'var(--color-gray-500)', fontSize: '1.1rem', marginBottom: '40px', lineHeight: 1.6 }}>
          Your payment was canceled or failed. Don't worry, your cart is still saved if you wish to try again.
        </p>

        <div className="flex justify-center gap-md" style={{ flexWrap: 'wrap' }}>
          <Link to="/cart" className="btn btn-primary" style={{ padding: '16px 32px' }}>
            <ArrowLeft size={18} /> Return to Cart
          </Link>
          <Link to="/shop" className="btn btn-outline" style={{ padding: '16px 32px' }}>
            <ShoppingBag size={18} /> Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Cancel;
