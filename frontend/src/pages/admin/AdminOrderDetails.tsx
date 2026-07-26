import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Package, User, MapPin, CreditCard, Copy, FileText } from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const ORDER_TRANSITIONS: Record<string, string[]> = {
  'pending': ['processing', 'cancelled'],
  'processing': ['shipped', 'cancelled'],
  'shipped': ['delivered', 'returned'],
  'delivered': ['returned'],
  'cancelled': [],
  'returned': []
};

const AdminOrderDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const fetchOrder = async () => {
    try {
      const res = await api.get(`/orders/${id}`);
      setOrder(res.data.data);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to load order details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleStatusChange = async (newStatus: string) => {
    if (!id || newStatus === order?.orderStatus) return;
    setUpdatingStatus(true);
    try {
      await api.patch(`/orders/${id}/status`, { orderStatus: newStatus });
      toast.success(`Order status updated to ${newStatus}`);
      await fetchOrder();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update order status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading) return <div style={{ padding: '32px', textAlign: 'center' }}>Loading order details...</div>;
  if (!order) return <div style={{ padding: '32px', textAlign: 'center' }}>Order not found.</div>;

  return (
    <div className="admin-order-details">
      <div className="flex items-center gap-md" style={{ marginBottom: '24px', flexWrap: 'wrap' }}>
        <button className="btn-back hide-desktop" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <h1 style={{ fontSize: '1.5rem', margin: 0 }}>
          Order #{order._id.substring(order._id.length - 8).toUpperCase()}
          <button
            onClick={() => {
              navigator.clipboard.writeText(order._id);
              toast.success('Full Order ID copied');
            }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '8px', marginLeft: '8px', color: '#9ca3af', verticalAlign: 'middle' }}
            title="Copy Full Order ID"
          >
            <Copy size={18} />
          </button>
        </h1>
        <select
          value={order.orderStatus}
          onChange={(e) => handleStatusChange(e.target.value)}
          disabled={updatingStatus}
          style={{
            padding: '8px 16px',
            borderRadius: '40px',
            fontSize: '0.875rem',
            fontWeight: 600,
            border: '2px solid',
            borderColor: order.orderStatus?.toLowerCase() === 'pending' ? '#fbbf24' : '#10b981',
            backgroundColor: order.orderStatus?.toLowerCase() === 'pending' ? '#fef3c7' : '#d1fae5',
            color: order.orderStatus?.toLowerCase() === 'pending' ? '#d97706' : '#059669',
            cursor: updatingStatus ? 'wait' : 'pointer',
            outline: 'none'
          }}
        >
          <option value={order.orderStatus}>{order.orderStatus.charAt(0).toUpperCase() + order.orderStatus.slice(1)}</option>
          {ORDER_TRANSITIONS[order.orderStatus.toLowerCase()]?.map((status: string) => (
            <option key={status} value={status}>
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-3 gap-lg">
        {/* Left Column: Products */}
        <div className="col-span-2">
          <div className="admin-card" style={{ padding: '24px', backgroundColor: '#fff', borderRadius: '12px' }}>
            <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Package size={20} /> Order Items
            </h3>
            <div className="flex flex-col gap-md">
              {order.products.map((item: any) => (
                <div key={item._id} className="flex gap-md" style={{ paddingBottom: '16px', borderBottom: '1px solid var(--color-gray-100)' }}>
                  <img src={item.productImage || 'https://placehold.co/80x80'} alt={item.productName} style={{ width: '80px', height: '80px', borderRadius: '8px', objectFit: 'cover' }} />
                  <div style={{ flex: 1 }}>
                    <h4 style={{ fontWeight: 500 }}>{item.productName}</h4>
                    <p style={{ color: 'var(--color-gray-500)', fontSize: '0.875rem' }}>
                      Color: {item.colorName} | Size: {item.sizeName}
                    </p>
                    <div className="flex justify-between items-center" style={{ marginTop: '8px' }}>
                      <span>Qty: {item.quantityOrderedByUser}</span>
                      <span style={{ fontWeight: 600 }}>${item.variantPrice.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="flex flex-col gap-sm" style={{ marginTop: '24px', borderTop: '1px solid var(--color-gray-100)', paddingTop: '16px' }}>
              <div className="flex justify-between" style={{ color: 'var(--color-gray-500)' }}>
                <span>Subtotal</span>
                <span>${order.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between" style={{ color: 'var(--color-gray-500)' }}>
                <span>Discount</span>
                <span>-${order.totalDiscount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between" style={{ color: 'var(--color-gray-500)' }}>
                <span>Tax</span>
                <span>${order.tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between" style={{ fontWeight: 600, fontSize: '1.125rem', marginTop: '8px', color: 'var(--color-black)' }}>
                <span>Total</span>
                <span>${order.total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Customer & Shipping */}
        <div className="col-span-1 flex flex-col gap-lg">
          <div className="admin-card" style={{ padding: '24px', backgroundColor: '#fff', borderRadius: '12px' }}>
            <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <User size={20} /> Customer
            </h3>
            <p style={{ fontWeight: 500 }}>{order.userId?.userName || 'Guest'}</p>
            <p style={{ color: 'var(--color-gray-500)', fontSize: '0.875rem' }}>{order.userId?.userEmail || 'N/A'}</p>
            <p style={{ color: 'var(--color-gray-500)', fontSize: '0.875rem', marginTop: '8px' }}>
              Order placed on {new Date(order.createdAt).toLocaleDateString()}
            </p>
          </div>

          <div className="admin-card" style={{ padding: '24px', backgroundColor: '#fff', borderRadius: '12px' }}>
            <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MapPin size={20} /> Shipping Address
            </h3>
            {order.shippingAddress ? (
              <>
                <p style={{ fontWeight: 500 }}>{order.shippingAddress.userName}</p>
                <p style={{ color: 'var(--color-gray-500)', fontSize: '0.875rem', marginTop: '4px' }}>
                  {order.shippingAddress.street}<br />
                  {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.zipcode}<br />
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

          <div className="admin-card" style={{ padding: '24px', backgroundColor: '#fff', borderRadius: '12px' }}>
            <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CreditCard size={20} /> Payment
            </h3>
            <div className="flex justify-between items-center" style={{ marginBottom: '8px' }}>
              <span style={{ color: 'var(--color-gray-500)' }}>Method</span>
              <span style={{ fontWeight: 500 }}>{order.paymentMethod}</span>
            </div>
            <div className="flex justify-between items-center">
              <span style={{ color: 'var(--color-gray-500)' }}>Status</span>
              <span style={{ padding: '2px 8px', borderRadius: '40px', fontSize: '0.75rem', backgroundColor: order.paymentStatus?.toLowerCase() === 'paid' ? '#d1fae5' : '#fef3c7', color: order.paymentStatus?.toLowerCase() === 'paid' ? '#10b981' : '#d97706' }}>
                {order.paymentStatus}
              </span>
            </div>
            {order.coupon?.couponCode && (
              <div className="flex justify-between items-center" style={{ marginTop: '8px' }}>
                <span style={{ color: 'var(--color-gray-500)' }}>Coupon</span>
                <span style={{ fontWeight: 500, fontSize: '0.85rem' }}>{order.coupon.couponCode} (-${order.coupon.couponDiscount?.toFixed(2)})</span>
              </div>
            )}
          </div>

          {/* Internal Note */}
          <div className="admin-card" style={{ padding: '24px', backgroundColor: '#fff', borderRadius: '12px' }}>
            <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FileText size={20} /> Internal Note
            </h3>
            <textarea
              className="input"
              placeholder="Add an internal note about this order..."
              rows={3}
              defaultValue={order.adminNote || ''}
              style={{ fontSize: '0.85rem', resize: 'vertical' }}
              onBlur={async (e) => {
                try {
                  await api.put(`/orders/${id}`, { adminNote: e.target.value });
                } catch (err) {
                  console.error('Failed to save note', err);
                }
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminOrderDetails;
