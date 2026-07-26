import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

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
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>
                  <input type="checkbox" checked={selectedOrders.length === orders.length && orders.length > 0} onChange={handleSelectAll} />
                </th>
                <th>Order ID</th>
                <th>Date</th>
                <th>Customer</th>
                <th>Total</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order._id}>
                  <td>
                    <input type="checkbox" checked={selectedOrders.includes(order._id)} onChange={(e) => handleSelectOne(e, order._id)} />
                  </td>
                  <td>{order._id.substring(order._id.length - 8).toUpperCase()}</td>
                  <td>{new Date(order.createdAt).toLocaleDateString()}</td>
                  <td>{order.userId?.userName || 'Guest'}</td>
                  <td>${order.total?.toFixed(2)}</td>
                  <td>
                    <span className={`status-badge ${order.orderStatus.toLowerCase()}`}>
                      {order.orderStatus}
                    </span>
                  </td>
                  <td>
                    <div className="flex gap-sm">
                      <select
                        className="input"
                        style={{ padding: '8px', fontSize: '0.875rem' }}
                        value={order.orderStatus}
                        onChange={(e) => handleStatusChange(order._id, e.target.value)}
                      >
                        <option value="pending">Pending</option>
                        <option value="processing">Processing</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                      <Link to={`/admin/orders/${order._id}`} className="btn btn-outline" style={{ padding: '8px 12px', fontSize: '0.875rem' }}>
                        View
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: 'var(--color-gray-500)' }}>
                    No orders found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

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
