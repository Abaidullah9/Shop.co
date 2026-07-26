import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Package } from 'lucide-react';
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

const AdminOrders = () => {
  const [orders, setOrders] = useState<any[]>([]);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);
  const [toStatus, setToStatus] = useState('');
  const limit = 10;

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/orders?page=${page}&limit=${limit}&status=${statusFilter}`);
      setOrders(res.data.data.orders);
      setTotalPages(res.data.data.totalPages);
    } catch (error) {
      console.error('Failed to fetch orders', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBulkUpdate = async () => {
    if (selectedOrders.length === 0 || !toStatus) return;
    setLoading(true);
    try {
      const res = await api.patch(`/orders/bulk-status`, { orderIds: selectedOrders, toStatus });
      toast.success(res.data.message || `Successfully updated orders`);
      setSelectedOrders([]);
      setToStatus('');
      fetchOrders();
    } catch (error: any) {
      console.error(error);
      toast.error(error.response?.data?.message || 'Failed to bulk update orders');
      setLoading(false);
    }
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedOrders(orders.map(o => o._id));
    } else {
      setSelectedOrders([]);
    }
  };

  const handleSelectOne = (e: React.ChangeEvent<HTMLInputElement>, id: string) => {
    if (e.target.checked) {
      setSelectedOrders(prev => [...prev, id]);
    } else {
      setSelectedOrders(prev => prev.filter(orderId => orderId !== id));
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [page, statusFilter]);

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { orderStatus: newStatus });
      fetchOrders();
    } catch (error) {
      console.error(error);
      toast.error('Failed to update order status');
    }
  };

  return (
    <div className="admin-orders" style={{ position: 'relative' }}>
      <div className="flex justify-between items-center" style={{ marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div className="flex items-center gap-md">
          <button className="btn-back hide-desktop" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Order Fulfillment Hub</h1>
        </div>

        <div className="flex gap-sm items-center">
          <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--color-gray-600)', whiteSpace: 'nowrap' }}>Filter by:</span>
          <select 
            className="input" 
            style={{ padding: '8px', fontSize: '0.875rem' }}
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {selectedOrders.length > 0 && (
          <div className="flex gap-sm items-center" style={{ backgroundColor: 'var(--color-white)', padding: '8px 16px', borderRadius: '8px', border: '1px solid var(--color-gray-200)' }}>
            <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>{selectedOrders.length} selected</span>
            <span style={{ fontSize: '0.875rem', color: 'var(--color-gray-500)' }}>to</span>
            <select 
              className="input" 
              style={{ padding: '8px', fontSize: '0.875rem', minWidth: '150px' }}
              value={toStatus}
              onChange={(e) => setToStatus(e.target.value)}
            >
              <option value="">Change all to...</option>
              <option value="pending">Pending</option>
              <option value="processing">Processing</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <button className="btn btn-primary" style={{ padding: '8px 16px', fontSize: '0.875rem' }} onClick={handleBulkUpdate} disabled={selectedOrders.length === 0 || !toStatus}>
              Apply
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div>Loading orders...</div>
      ) : (
        <div>
          {/* Header controls for Select All */}
          <div className="flex justify-between items-center" style={{ padding: '16px', background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb', marginBottom: '16px' }}>
            <label className="flex items-center gap-sm cursor-pointer">
              <input type="checkbox" checked={selectedOrders.length === orders.length && orders.length > 0} onChange={handleSelectAll} style={{ width: '18px', height: '18px' }} />
              <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Select All</span>
            </label>
            <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>{orders.length} orders on this page</span>
          </div>

          <div className="flex flex-col gap-md">
            {orders.map((order) => (
              <div key={order._id} style={{ 
                background: '#fff', 
                borderRadius: '16px', 
                padding: '20px',
                border: '1px solid #e5e7eb',
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px'
              }}>
                <div className="flex justify-between items-start flex-wrap gap-md">
                  <div className="flex gap-md items-start">
                    <input 
                      type="checkbox" 
                      checked={selectedOrders.includes(order._id)} 
                      onChange={(e) => handleSelectOne(e, order._id)} 
                      style={{ width: '18px', height: '18px', marginTop: '4px' }}
                    />
                    <div>
                      <h3 style={{ fontSize: '1.1rem', margin: '0 0 4px', fontWeight: 700, color: '#111827' }}>
                        Order #{order._id.substring(order._id.length - 8).toUpperCase()}
                      </h3>
                      <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                        {new Date(order.createdAt).toLocaleDateString()} at {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                      <div style={{ fontSize: '0.9rem', color: '#374151', marginTop: '8px', fontWeight: 500 }}>
                        Customer: {order.userId?.userName || 'Guest'}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827', marginBottom: '8px' }}>
                      ${order.total?.toFixed(2)}
                    </div>
                    <span className={`status-badge ${order.orderStatus.toLowerCase()}`} style={{ display: 'inline-block' }}>
                      {order.orderStatus}
                    </span>
                  </div>
                </div>

                <div className="flex justify-between items-center flex-wrap gap-sm" style={{ borderTop: '1px solid #f3f4f6', paddingTop: '16px' }}>
                  <div className="flex items-center gap-sm">
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#4b5563' }}>Update Status:</span>
                    <select
                      className="input"
                      style={{ padding: '6px 12px', fontSize: '0.85rem', minWidth: '140px', height: 'auto', minHeight: '36px' }}
                      value={order.orderStatus}
                      onChange={(e) => handleStatusChange(order._id, e.target.value)}
                    >
                      <option value={order.orderStatus}>{order.orderStatus.charAt(0).toUpperCase() + order.orderStatus.slice(1)}</option>
                      {ORDER_TRANSITIONS[order.orderStatus.toLowerCase()]?.map((status: string) => (
                        <option key={status} value={status}>
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Link to={`/admin/orders/${order._id}`} className="btn btn-outline" style={{ padding: '8px 24px', fontSize: '0.9rem' }}>
                    View Details
                  </Link>
                </div>
              </div>
            ))}
            {orders.length === 0 && (
              <div style={{ padding: '60px 20px', textAlign: 'center', background: '#fff', borderRadius: '16px', border: '1px solid #e5e7eb' }}>
                <Package size={48} style={{ margin: '0 auto 16px', color: '#d1d5db' }} />
                <h3 style={{ fontSize: '1.25rem', margin: '0 0 8px' }}>No orders found</h3>
                <p style={{ color: '#6b7280', margin: 0 }}>There are no orders matching your current filters.</p>
              </div>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex justify-between items-center" style={{ padding: '16px', borderTop: '1px solid var(--color-gray-100)' }}>
              <button
                className="btn btn-outline"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </button>
              <span>Page {page} of {totalPages}</span>
              <button
                className="btn btn-outline"
                disabled={page === totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminOrders;
