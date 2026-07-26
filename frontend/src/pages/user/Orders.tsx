import { useState, useEffect } from 'react';
import { PackageOpen, Clock, AlertCircle, X, Eye, Star } from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../services/api';
import { useNavigate } from 'react-router-dom';

const Orders = () => {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [reviewProduct, setReviewProduct] = useState<{ productId: string; orderId: string } | null>(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, reviewDetail: '' });
  const [submittingReview, setSubmittingReview] = useState(false);
  const navigate = useNavigate();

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

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewProduct) return;
    setSubmittingReview(true);
    try {
      await api.post('/reviews', {
        productId: reviewProduct.productId,
        rating: reviewForm.rating,
        reviewDetail: reviewForm.reviewDetail
      });
      toast.success('Review submitted!');
      setReviewProduct(null);
      setReviewForm({ rating: 5, reviewDetail: '' });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    if (!window.confirm("Are you sure you want to cancel this order?")) return;
    try {
      await api.patch(`/orders/${orderId}/cancel`);
      toast.success("Order cancelled successfully");
      fetchOrders();
      if (selectedOrder?._id === orderId) {
        setSelectedOrder((prev: any) => ({ ...prev, orderStatus: 'cancelled' }));
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to cancel order');
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!window.confirm("Are you sure you want to remove this order from your history?")) return;
    try {
      await api.patch(`/orders/${orderId}/soft-delete`);
      toast.success("Order removed from history");
      setOrders(orders.filter(o => o._id !== orderId));
      if (selectedOrder?._id === orderId) {
        setSelectedOrder(null);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to remove order');
    }
  };

  if (loading) return (
    <div className="container user-orders" style={{ paddingTop: '24px' }}>
      <div className="page-header flex items-center gap-md">
        <button className="btn-back hide-desktop" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <h2 style={{ margin: 0 }}>Order History</h2>
      </div>
      <div className="empty-state">
        <div className="skeleton" style={{ height: '180px', marginBottom: '16px' }} />
        <div className="skeleton" style={{ height: '180px', marginBottom: '16px' }} />
      </div>
    </div>
  );

  return (
    <div className="container user-orders animate-slide-up" style={{ paddingTop: '24px', paddingBottom: '40px' }}>
      <div className="page-header flex items-center gap-md">
        <button className="btn-back hide-desktop" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <h2 style={{ margin: 0 }}>Order History</h2>
      </div>
      
      {orders.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <PackageOpen size={36} />
          </div>
          <p>You haven't placed any orders yet.</p>
          <button className="btn btn-primary" style={{ display: 'inline-flex', marginTop: '12px' }} onClick={() => navigate('/shop')}>Start Shopping</button>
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
                    <button className="btn btn-outline" style={{ padding: '10px 20px', fontSize: '0.9rem' }}
                      onClick={() => setReviewProduct({ productId: order.products[0]?.productId?._id || order.products[0]?.productId, orderId: order._id })}>
                      <Star size={14} /> Write Review
                    </button>
                  )}
                  {['pending', 'processing'].includes(order.orderStatus.toLowerCase()) && (
                    <button className="btn btn-outline" style={{ padding: '10px 20px', fontSize: '0.9rem', color: 'var(--color-danger)', borderColor: 'var(--color-danger)' }}
                      onClick={() => handleCancelOrder(order._id)}>
                      Cancel
                    </button>
                  )}
                  <button className="btn btn-outline" style={{ padding: '10px 20px', fontSize: '0.9rem', color: 'var(--color-danger)' }}
                    onClick={() => handleDeleteOrder(order._id)}>
                    <X size={14} /> Delete
                  </button>
                  <button className="btn btn-primary" style={{ padding: '10px 20px', fontSize: '0.9rem' }}
                    onClick={() => setSelectedOrder(order)}>
                    <Eye size={14} /> View Details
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

      {/* ===== Order Detail Modal ===== */}
      {selectedOrder && (
        <div 
          style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}
          onClick={() => setSelectedOrder(null)}
        >
          <div 
            style={{ background: '#fff', borderRadius: '24px', maxWidth: '600px', width: '100%', maxHeight: '80vh', overflowY: 'auto', padding: '32px', animation: 'scaleIn 0.3s ease-out' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center" style={{ marginBottom: '24px' }}>
              <h3 style={{ fontSize: '1.5rem' }}>Order #{selectedOrder._id.substring(selectedOrder._id.length - 8).toUpperCase()}</h3>
              <button className="btn btn-outline" style={{ padding: '8px' }} onClick={() => setSelectedOrder(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="flex items-center gap-sm" style={{ marginBottom: '24px' }}>
              <span className={`order-status status-${selectedOrder.orderStatus.toLowerCase()}`}>
                {selectedOrder.orderStatus}
              </span>
              <span style={{ fontSize: '0.85rem', color: 'var(--color-gray-500)' }}>
                {new Date(selectedOrder.createdAt).toLocaleDateString()}
              </span>
            </div>

            <h4 style={{ fontWeight: 600, marginBottom: '16px', fontFamily: 'var(--font-body)' }}>Items</h4>
            <div className="flex flex-col gap-md" style={{ marginBottom: '24px' }}>
              {selectedOrder.products.map((item: any, i: number) => (
                <div key={i} className="flex gap-md" style={{ padding: '12px 0', borderBottom: '1px solid rgba(0,0,0,0.04)' }}>
                  <img src={item.productImage || 'https://placehold.co/60x60'} alt={item.productName} style={{ width: '60px', height: '60px', borderRadius: '10px', objectFit: 'cover', background: 'var(--color-gray-100)' }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, marginBottom: '4px' }}>{item.productName}</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--color-gray-500)' }}>{item.colorName} | {item.sizeName}</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--color-gray-500)' }}>Qty: {item.quantityOrderedByUser}</div>
                  </div>
                  <div style={{ fontWeight: 700 }}>${(item.variantPrice * item.quantityOrderedByUser).toFixed(2)}</div>
                </div>
              ))}
            </div>

            <div style={{ borderTop: '1px solid rgba(0,0,0,0.06)', paddingTop: '16px' }}>
              <div className="flex justify-between" style={{ marginBottom: '8px', color: 'var(--color-gray-500)', fontSize: '0.9rem' }}>
                <span>Subtotal</span><span>${selectedOrder.subtotal?.toFixed(2)}</span>
              </div>
              {selectedOrder.totalDiscount > 0 && (
                <div className="flex justify-between" style={{ marginBottom: '8px', color: '#10b981', fontSize: '0.9rem' }}>
                  <span>Discount</span><span>-${selectedOrder.totalDiscount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between" style={{ fontSize: '1.25rem', fontWeight: 700, marginTop: '12px', paddingTop: '12px', borderTop: '1px solid rgba(0,0,0,0.06)' }}>
                <span>Total</span><span>${selectedOrder.total?.toFixed(2)}</span>
              </div>
            </div>

            {selectedOrder.shippingAddress && (
              <div style={{ marginTop: '24px', padding: '16px', background: '#f9fafb', borderRadius: '12px' }}>
                <h4 style={{ fontWeight: 600, marginBottom: '8px', fontFamily: 'var(--font-body)', fontSize: '0.9rem' }}>Shipping Address</h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--color-gray-500)', lineHeight: 1.6 }}>
                  {selectedOrder.shippingAddress.street}<br />
                  {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state} {selectedOrder.shippingAddress.zipcode}<br />
                  {selectedOrder.shippingAddress.country}<br />
                  Phone: {selectedOrder.shippingAddress.phone}
                </p>
              </div>
            )}

            <div className="flex justify-between items-center" style={{ marginTop: '24px', fontSize: '0.85rem', color: 'var(--color-gray-500)' }}>
              <span>Payment: {selectedOrder.paymentMethod}</span>
              <span>Status: {selectedOrder.paymentStatus}</span>
            </div>
          </div>
        </div>
      )}

      {/* ===== Review Form Modal ===== */}
      {reviewProduct && (
        <div 
          style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}
          onClick={() => { setReviewProduct(null); setReviewForm({ rating: 5, reviewDetail: '' }); }}
        >
          <div 
            style={{ background: '#fff', borderRadius: '24px', maxWidth: '480px', width: '100%', padding: '32px', animation: 'scaleIn 0.3s ease-out' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontSize: '1.25rem', marginBottom: '20px' }}>Write a Review</h3>
            <form onSubmit={handleSubmitReview}>
              <div className="input-group">
                <label className="label">Rating</label>
                <select className="input" value={reviewForm.rating} onChange={e => setReviewForm({...reviewForm, rating: Number(e.target.value)})} style={{ width: 'auto' }}>
                  {[5,4,3,2,1].map(n => <option key={n} value={n}>{n} Star{n > 1 ? 's' : ''}</option>)}
                </select>
              </div>
              <div className="input-group">
                <label className="label">Review</label>
                <textarea className="input" value={reviewForm.reviewDetail} onChange={e => setReviewForm({...reviewForm, reviewDetail: e.target.value})} placeholder="Share your thoughts..." required rows={4} />
              </div>
              <div className="flex gap-sm">
                <button type="submit" className="btn btn-primary" disabled={submittingReview}>
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
                <button type="button" className="btn btn-outline" onClick={() => { setReviewProduct(null); setReviewForm({ rating: 5, reviewDetail: '' }); }}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Orders;
