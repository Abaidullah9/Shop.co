import { useState, useEffect } from 'react';
import { PackageOpen, Clock, AlertCircle } from 'lucide-react';
import api from '../../services/api';

const Orders = () => {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await api.get('/orders/my-orders');
        setOrders(res.data.data);
      } catch (error) {
        console.error('Failed to fetch orders', error);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, []);

  if (loading) return (
    <div className="user-orders">
      <div className="page-header">
        <h2>Order History</h2>
      </div>
      <div className="empty-state">
        <div className="skeleton" style={{ height: '180px', marginBottom: '16px' }} />
        <div className="skeleton" style={{ height: '180px', marginBottom: '16px' }} />
      </div>
    </div>
  );

  return (
    <div className="user-orders animate-slide-up">
      <div className="page-header">
        <h2>Order History</h2>
      </div>
      
      {orders.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <PackageOpen size={36} />
          </div>
          <p>You haven't placed any orders yet.</p>
          <a href="/shop" className="btn btn-primary" style={{ display: 'inline-flex', marginTop: '12px' }}>Start Shopping</a>
        </div>
      ) : (
        <div className="orders-list flex flex-col gap-md">
          {orders.map((order, index) => (
            <div key={order._id} className="order-card" style={{ animationDelay: `${index * 0.05}s` }}>
              <div className="order-header flex justify-between items-start">
                <div>
                  <div className="order-id">Order #{order._id.substring(order._id.length - 8).toUpperCase()}</div>
                  <div className="order-date flex items-center gap-sm mt-1" style={{ marginTop: '4px' }}>
                    <Clock size={14} /> 
                    {new Date(order.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric', month: 'short', day: 'numeric',
                      hour: '2-digit', minute: '2-digit'
                    })}
                  </div>
                </div>
                <div className={`order-status status-${order.orderStatus.toLowerCase()}`}>
                  {order.orderStatus}
                </div>
              </div>
              
              <div className="order-details flex justify-between items-center flex-wrap gap-md">
                <div className="order-info">
                  <div style={{ color: 'var(--color-gray-500)', fontSize: '0.85rem', marginBottom: '4px' }}>Total Amount</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>${order.total?.toFixed(2)}</div>
                  <div style={{ color: 'var(--color-gray-500)', fontSize: '0.85rem', marginTop: '2px' }}>
                    {order.products?.length || 0} {order.products?.length === 1 ? 'item' : 'items'}
                  </div>
                </div>
                
                <div className="order-actions flex gap-sm">
                  {order.orderStatus === 'delivered' && (
                     <button className="btn btn-outline" style={{ padding: '10px 20px', fontSize: '0.9rem' }} onClick={() => {
                        import('react-hot-toast').then(({ toast }) => toast('Coming soon: Write Review from Orders'));
                     }}>
                       Write Review
                     </button>
                  )}
                  <button className="btn btn-primary" style={{ padding: '10px 20px', fontSize: '0.9rem' }} onClick={() => {
                      import('react-hot-toast').then(({ toast }) => toast('Coming soon: View Order Details'));
                  }}>
                    View Details
                  </button>
                </div>
              </div>
              
              {order.paymentMethod && order.paymentStatus?.toLowerCase() !== 'paid' && (
                 <div style={{ padding: '12px 24px', backgroundColor: '#fef3c7', color: '#d97706', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <AlertCircle size={14} /> Pending Payment ({order.paymentMethod})
                 </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Orders;
