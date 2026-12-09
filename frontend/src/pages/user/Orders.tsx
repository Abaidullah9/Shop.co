import { useState, useEffect, useCallback } from 'react';
import { PackageOpen, Clock, AlertCircle, X, Eye, Star, ArrowLeft } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import type { Order } from '@shared/types';
import api from '../../services/api';
import Modal from '../../components/Modal';

const getProductId = (raw: unknown): string => {
  if (typeof raw === 'string') return raw;
  if (raw && typeof raw === 'object' && '_id' in raw) return String((raw as { _id: string })._id);
  return '';
};

const Orders = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [reviewProductId, setReviewProductId] = useState('');
  const [reviewForm, setReviewForm] = useState({ rating: 5, reviewDetail: '' });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{ type: 'cancel' | 'delete'; orderId: string } | null>(null);
  const navigate = useNavigate();

  const fetchOrders = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await api.get('/orders/my-orders', { signal });
      setOrders(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'CanceledError') return;
      toast.error('Failed to load order history');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void fetchOrders(controller.signal);
    return () => controller.abort();
  }, [fetchOrders]);

  const openReviewModal = (order: Order) => {
    const firstProdId = getProductId(order.products?.[0]?.productId);
    setReviewOrder(order);
    setReviewProductId(firstProdId);
    setReviewForm({ rating: 5, reviewDetail: '' });
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewProductId) return;
    setSubmittingReview(true);
    try {
      await api.post('/reviews', {
        productId: reviewProductId,
        rating: reviewForm.rating,
        reviewDetail: reviewForm.reviewDetail,
      });
      toast.success('Review published');
      setReviewOrder(null);
      setReviewForm({ rating: 5, reviewDetail: '' });
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const executeConfirmAction = async () => {
    if (!confirmAction) return;
    const { type, orderId } = confirmAction;
    setConfirmAction(null);

    try {
      if (type === 'cancel') {
        await api.patch(`/orders/${orderId}/cancel`);
        toast.success('Order cancelled');
        await fetchOrders();
        if (selectedOrder?._id === orderId) {
          setSelectedOrder((prev) => (prev ? { ...prev, orderStatus: 'cancelled' } : prev));
        }
      } else {
        await api.patch(`/orders/${orderId}/soft-delete`);
        toast.success('Order removed from history');
        setOrders((prev) => prev.filter((o) => o._id !== orderId));
        if (selectedOrder?._id === orderId) {
          setSelectedOrder(null);
        }
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || `Failed to ${type} order`);
    }
  };

  if (loading) {
    return (
      <div className="user-orders" aria-busy="true" aria-label="Loading orders">
        <div className="page-header flex items-center gap-md">
          <button type="button" className="btn-back hide-desktop" onClick={() => navigate(-1)}>
            <ArrowLeft size={16} aria-hidden="true" /> Back
          </button>
          <h2 style={{ margin: 0 }}>Order History</h2>
        </div>
        <div className="flex flex-col gap-md">
          <div className="skeleton" style={{ height: '148px' }} />
          <div className="skeleton" style={{ height: '148px' }} />
        </div>
      </div>
    );
  }

  return (
    <div className="user-orders animate-slide-up">
      <div className="page-header flex items-center gap-md">
        <button type="button" className="btn-back hide-desktop" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} aria-hidden="true" /> Back
        </button>
        <h2 style={{ margin: 0 }}>Order History</h2>
      </div>

      {orders.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <PackageOpen size={32} aria-hidden="true" />
          </div>
          <p>You haven't placed any orders yet.</p>
          <button type="button" className="btn btn-primary" onClick={() => navigate('/shop')}>
            Start Shopping
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-md">
          {orders.map((order) => {
            const statusLower = order.orderStatus.toLowerCase();
            return (
              <article key={order._id} className="order-card">
                <div className="order-header flex justify-between items-start flex-wrap gap-sm">
                  <div>
                    <div className="order-id">Order #{order._id.slice(-8).toUpperCase()}</div>
                    <div className="order-date flex items-center gap-xs">
                      <Clock size={13} aria-hidden="true" />
                      {new Date(order.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </div>
                  </div>
                  <span className={`order-status status-${statusLower}`}>{order.orderStatus}</span>
                </div>

                <div className="order-details flex justify-between items-center flex-wrap gap-md">
                  <div>
                    <div style={{ color: 'var(--color-gray-500)', fontSize: '0.8rem' }}>Total</div>
                    <div className="tabular-nums" style={{ fontSize: '1.2rem', fontWeight: 800 }}>
                      ${Number(order.total || 0).toFixed(2)}
                    </div>
                    <div style={{ color: 'var(--color-gray-500)', fontSize: '0.8rem' }}>
                      {order.products?.length || 0} {order.products?.length === 1 ? 'item' : 'items'}
                    </div>
                  </div>

                  <div className="flex gap-sm flex-wrap">
                    {statusLower === 'delivered' && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => openReviewModal(order)}
                      >
                        <Star size={14} aria-hidden="true" /> Write Review
                      </button>
                    )}
                    {['pending', 'processing'].includes(statusLower) && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ color: 'var(--color-danger)', borderColor: '#fecaca' }}
                        onClick={() => setConfirmAction({ type: 'cancel', orderId: order._id })}
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ color: 'var(--color-danger)', borderColor: '#fecaca' }}
                      onClick={() => setConfirmAction({ type: 'delete', orderId: order._id })}
                    >
                      <X size={14} aria-hidden="true" /> Remove
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setSelectedOrder(order)}
                    >
                      <Eye size={14} aria-hidden="true" /> Details
                    </button>
                  </div>
                </div>

                {order.paymentMethod && order.paymentStatus?.toLowerCase() !== 'paid' && (
                  <div className="order-pending-banner">
                    <AlertCircle size={14} aria-hidden="true" /> Pending Payment ({order.paymentMethod})
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Order Detail Modal */}
      <Modal
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Order #${selectedOrder._id.slice(-8).toUpperCase()}` : 'Order Details'}
        maxWidth="560px"
      >
        {selectedOrder && (
          <>
            <div className="flex items-center gap-sm" style={{ marginBottom: '20px' }}>
              <span className={`order-status status-${selectedOrder.orderStatus.toLowerCase()}`}>
                {selectedOrder.orderStatus}
              </span>
              <span style={{ fontSize: '0.85rem', color: 'var(--color-gray-500)' }}>
                {new Date(selectedOrder.createdAt).toLocaleDateString()}
              </span>
            </div>

            <div style={{ marginBottom: '20px' }}>
              {selectedOrder.products.map((item, i) => (
                <div key={`${item.productVariantStockId}-${i}`} className="order-modal-item">
                  <img src={item.productImage} alt={item.productName} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600 }}>{item.productName}</div>
                    <div style={{ fontSize: '0.825rem', color: 'var(--color-gray-500)' }}>
                      {item.colorName} · {item.sizeName} · Qty {item.quantityOrderedByUser}
                    </div>
                  </div>
                  <div className="tabular-nums" style={{ fontWeight: 700 }}>
                    ${(item.variantPrice * item.quantityOrderedByUser).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '14px' }}>
              <div className="flex justify-between" style={{ marginBottom: '8px', color: 'var(--color-gray-500)', fontSize: '0.9rem' }}>
                <span>Subtotal</span>
                <span className="tabular-nums">${Number(selectedOrder.subtotal || 0).toFixed(2)}</span>
              </div>
              {Number(selectedOrder.totalDiscount || 0) > 0 && (
                <div className="flex justify-between" style={{ marginBottom: '8px', color: 'var(--color-green)', fontSize: '0.9rem' }}>
                  <span>Discount</span>
                  <span className="tabular-nums">-${Number(selectedOrder.totalDiscount || 0).toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between" style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: '10px', paddingTop: '10px', borderTop: '1px solid var(--color-border)' }}>
                <span>Total</span>
                <span className="tabular-nums">${Number(selectedOrder.total || 0).toFixed(2)}</span>
              </div>
            </div>

            {selectedOrder.shippingAddress && (
              <div style={{ marginTop: '20px', padding: '14px 16px', background: 'var(--color-surface-subtle)', borderRadius: 'var(--radius-sm)' }}>
                <div className="label" style={{ marginBottom: '4px' }}>Shipping Address</div>
                <p style={{ fontSize: '0.85rem', color: 'var(--color-gray-600)', lineHeight: 1.6 }}>
                  {selectedOrder.shippingAddress.street}
                  <br />
                  {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state}{' '}
                  {selectedOrder.shippingAddress.zipcode}
                  <br />
                  {selectedOrder.shippingAddress.country}
                  <br />
                  Phone: {selectedOrder.shippingAddress.phone}
                </p>
              </div>
            )}

            <div className="flex justify-between items-center" style={{ marginTop: '18px', fontSize: '0.825rem', color: 'var(--color-gray-500)' }}>
              <span>Payment: {selectedOrder.paymentMethod}</span>
              <span>Status: {selectedOrder.paymentStatus}</span>
            </div>
          </>
        )}
      </Modal>

      {/* Review Modal (supports multi-item orders) */}
      <Modal
        isOpen={Boolean(reviewOrder)}
        onClose={() => setReviewOrder(null)}
        title="Write a Product Review"
        maxWidth="460px"
      >
        {reviewOrder && (
          <form onSubmit={handleSubmitReview}>
            {reviewOrder.products.length > 1 && (
              <div className="input-group">
                <label htmlFor="order-review-product" className="label">Product</label>
                <select
                  id="order-review-product"
                  className="input"
                  value={reviewProductId}
                  onChange={(e) => setReviewProductId(e.target.value)}
                >
                  {reviewOrder.products.map((item, idx) => {
                    const pid = getProductId(item.productId);
                    return (
                      <option key={`${pid}-${idx}`} value={pid}>
                        {item.productName} ({item.colorName} / {item.sizeName})
                      </option>
                    );
                  })}
                </select>
              </div>
            )}
            <div className="input-group">
              <label htmlFor="order-review-rating" className="label">Rating</label>
              <select
                id="order-review-rating"
                className="input"
                value={reviewForm.rating}
                onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} Star{n > 1 ? 's' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="input-group">
              <label htmlFor="order-review-detail" className="label">Review</label>
              <textarea
                id="order-review-detail"
                className="input"
                value={reviewForm.reviewDetail}
                onChange={(e) => setReviewForm({ ...reviewForm, reviewDetail: e.target.value })}
                placeholder="Share your experience with quality and fit..."
                required
                rows={4}
              />
            </div>
            <div className="flex gap-sm">
              <button type="submit" className="btn btn-primary flex-1" disabled={submittingReview}>
                {submittingReview ? 'Publishing...' : 'Publish Review'}
              </button>
              <button type="button" className="btn btn-outline flex-1" onClick={() => setReviewOrder(null)}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Cancel / Remove Confirmation Modal */}
      <Modal
        isOpen={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        title={confirmAction?.type === 'cancel' ? 'Cancel Order?' : 'Remove Order?'}
        maxWidth="400px"
      >
        <p style={{ color: 'var(--color-gray-600)', fontSize: '0.925rem', marginBottom: '24px' }}>
          {confirmAction?.type === 'cancel'
            ? 'This will cancel your order and release reserved stock.'
            : 'This will remove the order from your order history view.'}
        </p>
        <div className="flex gap-sm">
          <button type="button" className="btn btn-danger flex-1" onClick={() => void executeConfirmAction()}>
            {confirmAction?.type === 'cancel' ? 'Cancel Order' : 'Remove'}
          </button>
          <button type="button" className="btn btn-outline flex-1" onClick={() => setConfirmAction(null)}>
            Keep
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default Orders;
