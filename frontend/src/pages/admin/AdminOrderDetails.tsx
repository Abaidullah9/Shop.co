import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Package, User, MapPin, CreditCard, Copy, FileText, CheckCircle2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import {
  COD_PAYMENT_TRANSITIONS,
  ORDER_TRANSITIONS,
  isCodPaymentMethod,
  type Order,
  type OrderPaymentStatus,
  type OrderStatus,
} from '@shared/types';
import api from '../../services/api';
import { copyToClipboard } from '../../utils/clipboard';

const fmtMoney = (val?: number | null) => Number(val ?? 0).toFixed(2);

const AdminOrderDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [updatingPayment, setUpdatingPayment] = useState(false);

  const fetchOrder = useCallback(async () => {
    if (!id) return;
    try {
      const res = await api.get(`/orders/${id}`);
      const loaded: Order | null = res.data?.data ?? null;
      setOrder(loaded);
      setAdminNote(loaded?.adminNote || '');
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || 'Failed to load order details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void fetchOrder();
  }, [fetchOrder]);

  const handleStatusChange = async (newStatus: string) => {
    if (!id || newStatus === order?.orderStatus) return;
    setUpdatingStatus(true);
    try {
      await api.patch(`/orders/${id}/status`, { orderStatus: newStatus });
      toast.success(`Order status updated to ${newStatus}`);
      await fetchOrder();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || 'Failed to update order status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handlePaymentStatusChange = async (newPaymentStatus: OrderPaymentStatus) => {
    if (!id || !order || newPaymentStatus === order.paymentStatus) return;
    setUpdatingPayment(true);
    try {
      await api.patch(`/orders/${id}/payment-status`, { paymentStatus: newPaymentStatus });
      toast.success(`Payment status updated to ${newPaymentStatus}`);
      await fetchOrder();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || 'Failed to update payment status');
    } finally {
      setUpdatingPayment(false);
    }
  };

  const handleSaveNote = async () => {
    if (!id || !order || adminNote === (order.adminNote || '')) return;
    try {
      await api.put(`/orders/${id}`, { adminNote });
      setOrder((prev) => (prev ? { ...prev, adminNote } : prev));
      toast.success('Internal note saved');
    } catch {
      toast.error('Failed to save internal note');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-md" aria-busy="true" aria-label="Loading order details">
        <div className="skeleton" style={{ height: '42px', width: '280px' }} />
        <div className="skeleton" style={{ height: '320px' }} />
      </div>
    );
  }
  if (!order) return <div style={{ padding: '32px', textAlign: 'center' }}>Order not found.</div>;

  const statusKey = (order.orderStatus?.toLowerCase() || 'pending') as OrderStatus;
  const allowedNext = ORDER_TRANSITIONS[statusKey] || [];
  const paymentStatusKey = (order.paymentStatus?.toLowerCase() || 'pending') as OrderPaymentStatus;
  const isCodOrder = isCodPaymentMethod(order.paymentMethod);
  const isOrderInactive = statusKey === 'cancelled' || statusKey === 'returned';
  const allowedNextPayment = isCodOrder
    ? (COD_PAYMENT_TRANSITIONS[paymentStatusKey] || []).filter(
        (s) => !(isOrderInactive && s === 'paid')
      )
    : [];
  const paymentBadgeClass =
    paymentStatusKey === 'paid'
      ? 'active'
      : paymentStatusKey === 'pending'
        ? 'warning'
        : 'inactive';
  const customerObj = typeof order.userId === 'object' && order.userId !== null ? order.userId : null;
  const couponCode = order.coupon?.couponCode || order.coupon?.code;
  const couponDiscount = order.coupon?.couponDiscount ?? order.coupon?.discount;

  return (
    <div className="admin-order-details">
      <div className="flex items-center gap-md" style={{ marginBottom: '24px', flexWrap: 'wrap' }}>
        <button type="button" className="btn-back hide-desktop" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <h1 style={{ fontSize: '1.5rem', margin: 0 }}>
          Order #{order._id.substring(order._id.length - 8).toUpperCase()}
          <button
            type="button"
            aria-label="Copy full order ID"
            onClick={async () => {
              const ok = await copyToClipboard(order._id);
              if (ok) toast.success('Full Order ID copied');
              else toast.error('Could not copy Order ID');
            }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '8px', marginLeft: '8px', color: '#9ca3af', verticalAlign: 'middle' }}
            title="Copy Full Order ID"
          >
            <Copy size={18} aria-hidden="true" />
          </button>
        </h1>
        <select
          aria-label="Order status"
          value={order.orderStatus}
          onChange={(e) => void handleStatusChange(e.target.value)}
          disabled={updatingStatus || allowedNext.length === 0}
          className={`status-badge ${statusKey}`}
          style={{
            padding: '7px 14px',
            fontSize: '0.85rem',
            border: '1px solid currentColor',
            cursor: updatingStatus ? 'wait' : allowedNext.length === 0 ? 'default' : 'pointer',
          }}
        >
          <option value={order.orderStatus}>
            {order.orderStatus.charAt(0).toUpperCase() + order.orderStatus.slice(1)}
          </option>
          {allowedNext.map((status) => (
            <option key={status} value={status}>
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-3 gap-lg">
        <div className="col-span-2">
          <div className="admin-card" style={{ padding: '24px', backgroundColor: '#fff', borderRadius: '12px' }}>
            <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Package size={20} aria-hidden="true" /> Order Items
            </h3>
            <div className="flex flex-col gap-md">
              {(order.products || []).map((item, idx) => (
                <div
                  key={`${item.productVariantStockId}-${idx}`}
                  className="flex gap-md"
                  style={{ paddingBottom: '16px', borderBottom: '1px solid var(--color-gray-100)' }}
                >
                  <img
                    src={item.productImage || 'https://placehold.co/80x80'}
                    alt={item.productName}
                    style={{ width: '80px', height: '80px', borderRadius: '8px', objectFit: 'cover' }}
                  />
                  <div style={{ flex: 1 }}>
                    <h4 style={{ fontWeight: 500 }}>{item.productName}</h4>
                    <p style={{ color: 'var(--color-gray-500)', fontSize: '0.875rem' }}>
                      Color: {item.colorName} | Size: {item.sizeName}
                    </p>
                    <div className="flex justify-between items-center" style={{ marginTop: '8px' }}>
                      <span>Qty: {item.quantityOrderedByUser}</span>
                      <span style={{ fontWeight: 600 }}>${fmtMoney(item.variantPrice)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-sm" style={{ marginTop: '24px', borderTop: '1px solid var(--color-gray-100)', paddingTop: '16px' }}>
              <div className="flex justify-between" style={{ color: 'var(--color-gray-500)' }}>
                <span>Subtotal</span>
                <span>${fmtMoney(order.subtotal)}</span>
              </div>
              <div className="flex justify-between" style={{ color: 'var(--color-gray-500)' }}>
                <span>Discount</span>
                <span>-${fmtMoney(order.totalDiscount)}</span>
              </div>
              <div className="flex justify-between" style={{ color: 'var(--color-gray-500)' }}>
                <span>Tax</span>
                <span>${fmtMoney(order.tax)}</span>
              </div>
              <div className="flex justify-between" style={{ fontWeight: 600, fontSize: '1.125rem', marginTop: '8px', color: 'var(--color-black)' }}>
                <span>Total</span>
                <span>${fmtMoney(order.total)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="col-span-1 flex flex-col gap-lg">
          <div className="admin-card" style={{ padding: '24px', backgroundColor: '#fff', borderRadius: '12px' }}>
            <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <User size={20} aria-hidden="true" /> Customer
            </h3>
            <p style={{ fontWeight: 500 }}>{customerObj?.userName || 'Guest'}</p>
            <p style={{ color: 'var(--color-gray-500)', fontSize: '0.875rem' }}>{customerObj?.userEmail || 'N/A'}</p>
            <p style={{ color: 'var(--color-gray-500)', fontSize: '0.875rem', marginTop: '8px' }}>
              Order placed on {new Date(order.createdAt).toLocaleDateString()}
            </p>
          </div>

          <div className="admin-card" style={{ padding: '24px', backgroundColor: '#fff', borderRadius: '12px' }}>
            <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MapPin size={20} aria-hidden="true" /> Shipping Address
            </h3>
            {order.shippingAddress ? (
              <>
                <p style={{ fontWeight: 500 }}>{order.shippingAddress.userName}</p>
                <p style={{ color: 'var(--color-gray-500)', fontSize: '0.875rem', marginTop: '4px' }}>
                  {order.shippingAddress.street}
                  <br />
                  {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.zipcode}
                  <br />
                  {order.shippingAddress.country}
                </p>
                <p style={{ color: 'var(--color-gray-500)', fontSize: '0.875rem', marginTop: '8px' }}>
                  Phone: {order.shippingAddress.phone}
                </p>
              </>
            ) : (
              <p style={{ color: 'var(--color-gray-500)' }}>Address not found</p>
            )}
          </div>

          <div className="admin-card">
            <h3 className="admin-card-title">
              <CreditCard size={18} aria-hidden="true" /> Payment
            </h3>
            <div className="flex justify-between items-center" style={{ marginBottom: '10px' }}>
              <span style={{ color: 'var(--color-gray-500)', fontSize: '0.875rem' }}>Method</span>
              <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{order.paymentMethod}</span>
            </div>
            <div className="flex justify-between items-center" style={{ marginBottom: isCodOrder ? '14px' : '8px' }}>
              <span style={{ color: 'var(--color-gray-500)', fontSize: '0.875rem' }}>Status</span>
              <span className={`admin-pill ${paymentBadgeClass}`} style={{ textTransform: 'capitalize' }}>
                {order.paymentStatus}
              </span>
            </div>

            {isCodOrder ? (
              <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '14px', marginTop: '8px' }}>
                {allowedNextPayment.length > 0 ? (
                  <>
                    <div className="input-group" style={{ marginBottom: '10px' }}>
                      <label htmlFor="cod-payment-status" className="label">Update COD Payment</label>
                      <select
                        id="cod-payment-status"
                        className="input"
                        style={{ minHeight: '38px', fontSize: '0.85rem' }}
                        value={paymentStatusKey}
                        disabled={updatingPayment}
                        onChange={(e) => void handlePaymentStatusChange(e.target.value as OrderPaymentStatus)}
                      >
                        <option value={paymentStatusKey}>
                          {paymentStatusKey.charAt(0).toUpperCase() + paymentStatusKey.slice(1)}
                        </option>
                        {allowedNextPayment.map((status) => (
                          <option key={status} value={status}>
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                          </option>
                        ))}
                      </select>
                    </div>
                    {paymentStatusKey === 'pending' && !isOrderInactive && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ width: '100%' }}
                        disabled={updatingPayment}
                        onClick={() => void handlePaymentStatusChange('paid')}
                      >
                        <CheckCircle2 size={15} aria-hidden="true" />
                        {updatingPayment ? 'Updating...' : 'Mark Cash Collected (Paid)'}
                      </button>
                    )}
                  </>
                ) : (
                  <p style={{ fontSize: '0.8rem', color: 'var(--color-gray-500)', margin: 0 }}>
                    {paymentStatusKey === 'refunded'
                      ? 'This COD payment has been refunded.'
                      : 'No further payment transitions available for this order.'}
                  </p>
                )}
              </div>
            ) : (
              <p style={{ fontSize: '0.78rem', color: 'var(--color-gray-500)', margin: '6px 0 0' }}>
                Managed automatically via Stripe webhooks.
              </p>
            )}

            {couponCode && (
              <div className="flex justify-between items-center" style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid var(--color-border)' }}>
                <span style={{ color: 'var(--color-gray-500)', fontSize: '0.875rem' }}>Coupon</span>
                <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                  {couponCode} (-${fmtMoney(couponDiscount)})
                </span>
              </div>
            )}
          </div>

          <div className="admin-card">
            <label htmlFor="admin-internal-note" className="admin-card-title">
              <FileText size={18} aria-hidden="true" /> Internal Note
            </label>
            <textarea
              id="admin-internal-note"
              className="input"
              placeholder="Add an internal note about this order..."
              rows={3}
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              style={{ fontSize: '0.85rem', resize: 'vertical' }}
            />
            {adminNote !== (order.adminNote || '') && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ marginTop: '12px', width: '100%' }}
                onClick={() => void handleSaveNote()}
              >
                Save Note
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminOrderDetails;
