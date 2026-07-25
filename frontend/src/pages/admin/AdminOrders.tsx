import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const AdminOrders = () => {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 10;

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/orders?page=${page}&limit=${limit}`);
      setOrders(res.data.data.orders);
      setTotalPages(res.data.data.totalPages);
    } catch (error) {
      console.error('Failed to fetch orders', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [page]);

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
    <div className="admin-orders">
      <h1 style={{ fontSize: '1.5rem', marginBottom: '24px' }}>Order Fulfillment Hub</h1>

      {loading ? (
        <div>Loading orders...</div>
      ) : (
        <div style={{ backgroundColor: 'var(--color-white)', borderRadius: '12px', border: '1px solid var(--color-gray-100)', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead style={{ backgroundColor: 'var(--color-gray-50)', borderBottom: '1px solid var(--color-gray-100)' }}>
              <tr>
                <th style={{ padding: '16px' }}>Order ID</th>
                <th style={{ padding: '16px' }}>Date</th>
                <th style={{ padding: '16px' }}>Customer</th>
                <th style={{ padding: '16px' }}>Total</th>
                <th style={{ padding: '16px' }}>Status</th>
                <th style={{ padding: '16px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order._id} style={{ borderBottom: '1px solid var(--color-gray-100)' }}>
                  <td style={{ padding: '16px', fontFamily: 'monospace' }}>{order._id.substring(order._id.length - 8).toUpperCase()}</td>
                  <td style={{ padding: '16px' }}>{new Date(order.createdAt).toLocaleDateString()}</td>
                  <td style={{ padding: '16px' }}>{order.userId?.userName || 'Guest'}</td>
                  <td style={{ padding: '16px' }}>${order.total?.toFixed(2)}</td>
                  <td style={{ padding: '16px' }}>
                    <span className={`status-${order.orderStatus.toLowerCase()}`} style={{ padding: '6px 12px', borderRadius: '40px', fontSize: '0.875rem' }}>
                      {order.orderStatus}
                    </span>
                  </td>
                  <td style={{ padding: '16px' }}>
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
                  <td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: 'var(--color-gray-500)' }}>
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
