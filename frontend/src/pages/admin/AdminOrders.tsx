import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Package, Copy, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import {
  ORDER_TRANSITIONS,
  isCodPaymentMethod,
  type Order,
  type OrderPaymentStatus,
  type OrderStatus,
} from '@shared/types';
import api from '../../services/api';
import Modal from '../../components/Modal';
import { copyToClipboard } from '../../utils/clipboard';

const AdminOrders = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';

  const [orders, setOrders] = useState<Order[]>([]);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchFilter, setSearchFilter] = useState(initialSearch);
  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);
  const [toStatus, setToStatus] = useState('');
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false);
  const [dateRange, setDateRange] = useState({ from: '', to: '' });
  const limit = 10;

  useEffect(() => {
    setSearchFilter(searchParams.get('search') || '');
  }, [searchParams]);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (statusFilter) params.append('status', statusFilter);
      if (dateRange.from) params.append('from', dateRange.from);
      if (dateRange.to) params.append('to', dateRange.to);
      if (searchFilter.trim()) params.append('search', searchFilter.trim());
      const res = await api.get(`/orders?${params.toString()}`);
      setOrders(res.data.data.orders || []);
      setTotalPages(res.data.data.totalPages || 1);
    } catch {
      setError('Failed to load orders.');
      toast.error('Failed to fetch orders');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, dateRange.from, dateRange.to, searchFilter]);

  useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  const handleBulkUpdate = () => {
    if (selectedOrders.length === 0 || !toStatus) return;
    setBulkConfirmOpen(true);
  };

  const executeBulkUpdate = async () => {
    setBulkConfirmOpen(false);
    setLoading(true);
    try {
      const res = await api.patch('/orders/bulk-status', { orderIds: selectedOrders, toStatus });
      toast.success(res.data.message || `Successfully updated ${selectedOrders.length} orders`);
      setSelectedOrders([]);
      setToStatus('');
      await fetchOrders();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || 'Failed to bulk update orders');
      setLoading(false);
    }
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedOrders(orders.map((o) => o._id));
    } else {
      setSelectedOrders([]);
    }
  };

  const handleSelectOne = (e: React.ChangeEvent<HTMLInputElement>, id: string) => {
    if (e.target.checked) {
      setSelectedOrders((prev) => [...prev, id]);
    } else {
      setSelectedOrders((prev) => prev.filter((orderId) => orderId !== id));
    }
  };

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { orderStatus: newStatus });
      toast.success(`Order status updated to ${newStatus}`);
      await fetchOrders();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || 'Failed to update order status');
    }
  };

  const handleCodPaymentStatusChange = async (orderId: string, paymentStatus: OrderPaymentStatus) => {
    try {
      await api.patch(`/orders/${orderId}/payment-status`, { paymentStatus });
      toast.success(`COD payment marked as ${paymentStatus}`);
      await fetchOrders();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || 'Failed to update payment status');
    }
  };

  return (
    <div className="admin-orders" style={{ position: 'relative' }}>
      <div className="admin-page-header">
        <div className="flex items-center gap-md">
          <button type="button" className="btn-back hide-desktop" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <div>
            <h1 className="admin-page-title">Orders</h1>
            <p className="admin-page-sub">Track fulfillment progress and batch-update order statuses.</p>
          </div>
        </div>

        <div className="admin-toolbar">
          {searchFilter && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setSearchFilter('');
                setSearchParams({});
                setPage(1);
              }}
            >
              Clear customer filter ✕
            </button>
          )}
          <select
            aria-label="Filter orders by status"
            className="input"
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
            <option value="returned">Returned</option>
          </select>
          <input
            type="date"
            aria-label="Filter from date"
            className="input"
            value={dateRange.from}
            onChange={(e) => {
              setDateRange((prev) => ({ ...prev, from: e.target.value }));
              setPage(1);
            }}
            title="From date"
          />
          <input
            type="date"
            aria-label="Filter to date"
            className="input"
            value={dateRange.to}
            onChange={(e) => {
              setDateRange((prev) => ({ ...prev, to: e.target.value }));
              setPage(1);
            }}
            title="To date"
          />
        </div>
      </div>

      {selectedOrders.length > 0 && (
        <div className="admin-bulk-bar">
          <span style={{ fontSize: '0.875rem', fontWeight: 700 }}>{selectedOrders.length} selected</span>
          <select
            aria-label="Bulk status target"
            className="input"
            style={{ width: 'auto', minHeight: '36px' }}
            value={toStatus}
            onChange={(e) => setToStatus(e.target.value)}
          >
            <option value="">Change all to...</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
            <option value="returned">Returned</option>
          </select>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleBulkUpdate}
            disabled={selectedOrders.length === 0 || !toStatus}
          >
            Apply
          </button>
        </div>
      )}

      {error && (
        <div role="alert" className="admin-alert-error">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col gap-md" aria-busy="true" aria-label="Loading orders">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton" style={{ height: '148px' }} />
          ))}
        </div>
      ) : (
        <div>
          <div className="flex justify-between items-center" style={{ padding: '16px', background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb', marginBottom: '16px' }}>
            <label className="flex items-center gap-sm cursor-pointer">
              <input
                type="checkbox"
                checked={selectedOrders.length === orders.length && orders.length > 0}
                onChange={handleSelectAll}
                style={{ width: '18px', height: '18px' }}
              />
              <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Select All</span>
            </label>
            <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>{orders.length} orders on this page</span>
          </div>

          <div className="flex flex-col gap-md">
            {orders.map((order) => {
              const customerName =
                typeof order.userId === 'object' && order.userId !== null ? order.userId.userName : 'Guest';
              const statusKey = (order.orderStatus?.toLowerCase() || 'pending') as OrderStatus;
              const allowedTransitions = ORDER_TRANSITIONS[statusKey] || [];
              const paymentStatusKey = (order.paymentStatus?.toLowerCase() || 'pending') as OrderPaymentStatus;
              const isCod = isCodPaymentMethod(order.paymentMethod);
              const canMarkCodPaid =
                isCod &&
                paymentStatusKey === 'pending' &&
                statusKey !== 'cancelled' &&
                statusKey !== 'returned';
              const paymentPillClass =
                paymentStatusKey === 'paid'
                  ? 'active'
                  : paymentStatusKey === 'pending'
                    ? 'warning'
                    : 'inactive';

              return (
                <div
                  key={order._id}
                  style={{
                    background: '#fff',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid #e5e7eb',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px',
                  }}
                >
                  <div className="flex justify-between items-start flex-wrap gap-md">
                    <div className="flex gap-md items-start">
                      <input
                        type="checkbox"
                        aria-label={`Select order ${order._id}`}
                        checked={selectedOrders.includes(order._id)}
                        onChange={(e) => handleSelectOne(e, order._id)}
                        style={{ width: '18px', height: '18px', marginTop: '4px' }}
                      />
                      <div>
                        <h3 style={{ fontSize: '1.1rem', margin: '0 0 4px', fontWeight: 700, color: '#111827' }}>
                          Order #{order._id.substring(order._id.length - 8).toUpperCase()}
                        </h3>
                        <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                          {new Date(order.createdAt).toLocaleDateString()} at{' '}
                          {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                        <div style={{ fontSize: '0.9rem', color: '#374151', marginTop: '8px', fontWeight: 500 }}>
                          Customer: {customerName}
                        </div>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className="tabular-nums" style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827', marginBottom: '8px' }}>
                        ${Number(order.total || 0).toFixed(2)}
                      </div>
                      <div className="flex gap-xs items-center justify-end flex-wrap">
                        <span className={`admin-pill ${paymentPillClass}`} style={{ textTransform: 'capitalize' }}>
                          {order.paymentMethod}: {order.paymentStatus}
                        </span>
                        <span className={`status-badge ${statusKey}`}>
                          {order.orderStatus}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-between items-center flex-wrap gap-sm" style={{ borderTop: '1px solid #f3f4f6', paddingTop: '16px' }}>
                    <div className="flex items-center gap-sm">
                      <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#4b5563' }}>Update Status:</span>
                      <select
                        aria-label={`Update status for order ${order._id}`}
                        className="input"
                        style={{ padding: '6px 12px', fontSize: '0.85rem', width: 'auto', minWidth: '140px', minHeight: '36px' }}
                        value={order.orderStatus}
                        disabled={allowedTransitions.length === 0}
                        onChange={(e) => void handleStatusChange(order._id, e.target.value)}
                      >
                        <option value={order.orderStatus}>
                          {order.orderStatus.charAt(0).toUpperCase() + order.orderStatus.slice(1)}
                        </option>
                        {allowedTransitions.map((status) => (
                          <option key={status} value={status}>
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center gap-sm flex-wrap">
                      {canMarkCodPaid && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => void handleCodPaymentStatusChange(order._id, 'paid')}
                        >
                          <CheckCircle2 size={14} aria-hidden="true" /> Mark Paid
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label="Copy Order ID"
                        onClick={async () => {
                          const ok = await copyToClipboard(order._id);
                          if (ok) toast.success('Order ID copied');
                          else toast.error('Could not copy Order ID');
                        }}
                        className="btn btn-outline"
                        style={{ padding: '8px 12px', fontSize: '0.8rem' }}
                        title="Copy Order ID"
                      >
                        <Copy size={14} aria-hidden="true" />
                      </button>
                      <Link to={`/admin/orders/${order._id}`} className="btn btn-outline" style={{ padding: '8px 24px', fontSize: '0.9rem' }}>
                        View Details
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
            {orders.length === 0 && (
              <div style={{ padding: '60px 20px', textAlign: 'center', background: '#fff', borderRadius: '16px', border: '1px solid #e5e7eb' }}>
                <Package size={48} style={{ margin: '0 auto 16px', color: '#d1d5db' }} aria-hidden="true" />
                <h3 style={{ fontSize: '1.25rem', margin: '0 0 8px' }}>No orders found</h3>
                <p style={{ color: '#6b7280', margin: 0 }}>There are no orders matching your current filters.</p>
              </div>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex justify-between items-center" style={{ padding: '16px', borderTop: '1px solid var(--color-gray-100)' }}>
              <button type="button" className="btn btn-outline" disabled={page === 1} onClick={() => setPage(page - 1)}>
                Previous
              </button>
              <span>
                Page {page} of {totalPages}
              </span>
              <button type="button" className="btn btn-outline" disabled={page === totalPages} onClick={() => setPage(page + 1)}>
                Next
              </button>
            </div>
          )}
        </div>
      )}

      <Modal isOpen={bulkConfirmOpen} onClose={() => setBulkConfirmOpen(false)} title="Confirm Bulk Update">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <AlertTriangle size={22} color="#d97706" aria-hidden="true" />
          </div>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#6b7280' }}>This action cannot be undone</p>
        </div>
        <p style={{ fontSize: '0.9rem', color: '#374151', marginBottom: '24px' }}>
          Are you sure you want to change{' '}
          <strong>
            {selectedOrders.length} order{selectedOrders.length !== 1 ? 's' : ''}
          </strong>{' '}
          to <strong>{toStatus ? toStatus.charAt(0).toUpperCase() + toStatus.slice(1) : ''}</strong>?
          {toStatus === 'cancelled' && (
            <span style={{ display: 'block', marginTop: '8px', color: '#dc2626', fontSize: '0.85rem' }}>
              This will trigger stock restoration and refund processing.
            </span>
          )}
        </p>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button type="button" className="btn btn-primary" style={{ flex: 1, padding: '12px' }} onClick={() => void executeBulkUpdate()}>
            Yes, Update {selectedOrders.length} Orders
          </button>
          <button type="button" className="btn btn-outline" style={{ flex: 1, padding: '12px' }} onClick={() => setBulkConfirmOpen(false)}>
            Cancel
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default AdminOrders;
