import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  ShoppingBag,
  Users,
  Package,
  RefreshCw,
  Clock,
  AlertCircle,
  ExternalLink,
  Copy,
  Check,
  Download,
  Radio,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { ORDER_TRANSITIONS, type ApiResponse, type Order, type OrderStatus } from '@shared/types';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { copyToClipboard } from '../../utils/clipboard';

interface OverviewData {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  totalProducts: number;
}

interface SalesChartPoint {
  _id: string;
  revenue: number;
  ordersCount?: number;
}

interface OrderDistItem {
  _id: OrderStatus;
  count: number;
}

interface TopProduct {
  _id: string;
  productName: string;
  productImage?: string;
  totalQuantitySold: number;
  totalRevenue: number;
}

const STATUS_COLORS: Record<string, string> = {
  pending: '#d97706',
  processing: '#2563eb',
  shipped: '#0f766e',
  delivered: '#16a34a',
  cancelled: '#dc2626',
  returned: '#71717a',
};

const fmt = (n: number) => {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${n.toFixed(2)}`;
};

const fmtYAxis = (v: number) => {
  if (v >= 1000) return `$${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k`;
  return `$${v}`;
};

const StatCard = ({
  title,
  value,
  icon,
  bg,
  fg,
  loading,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  bg: string;
  fg: string;
  loading?: boolean;
}) => (
  <div className="admin-stat-card">
    {loading ? (
      <div className="flex flex-col gap-sm">
        <div className="skeleton" style={{ width: '90px', height: '14px' }} />
        <div className="skeleton" style={{ width: '120px', height: '30px' }} />
      </div>
    ) : (
      <>
        <div className="admin-stat-head">
          <span className="admin-stat-label">{title}</span>
          <div className="admin-stat-icon" style={{ background: bg, color: fg }}>
            {icon}
          </div>
        </div>
        <div className="stat-value">{value}</div>
      </>
    )}
  </div>
);

const OrderDistributionChart = ({ data, loading }: { data: OrderDistItem[]; loading: boolean }) => {
  if (loading) return <div className="skeleton" style={{ width: '100%', height: '260px' }} />;
  if (data.length === 0) {
    return (
      <div style={{ padding: '48px 16px', textAlign: 'center', color: 'var(--color-gray-500)', fontSize: '0.9rem' }}>
        No order distribution data yet.
      </div>
    );
  }

  const total = data.reduce((s, d) => s + d.count, 0) || 1;
  return (
    <div style={{ height: 280 }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="count"
            nameKey="_id"
            cx="50%"
            cy="46%"
            innerRadius={62}
            outerRadius={96}
            paddingAngle={3}
            stroke="none"
          >
            {data.map((entry) => (
              <Cell key={entry._id} fill={STATUS_COLORS[entry._id] || '#71717a'} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value) => {
              const num = Number(value ?? 0);
              return [`${num} (${((num / total) * 100).toFixed(0)}%)`, 'Orders'];
            }}
            contentStyle={{
              borderRadius: '10px',
              border: '1px solid #e4e4e7',
              boxShadow: '0 8px 24px rgba(11,11,12,0.08)',
              fontSize: '0.825rem',
            }}
          />
          <Legend
            verticalAlign="bottom"
            iconType="circle"
            iconSize={9}
            formatter={(value: string) => (
              <span style={{ fontSize: '0.78rem', color: '#52525b', textTransform: 'capitalize' }}>{value}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

const AdminDashboard = () => {
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [chartData, setChartData] = useState<SalesChartPoint[]>([]);
  const [orderDistribution, setOrderDistribution] = useState<OrderDistItem[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [timeframe, setTimeframe] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navigate = useNavigate();

  const loadData = useCallback(
    async (showLoader = true) => {
      if (showLoader) setLoading(true);
      setError('');
      try {
        const [overviewRes, chartRes, distRes, topRes, ordersRes] = await Promise.all([
          api.get<ApiResponse<OverviewData>>('/analytics/overview'),
          api.get<ApiResponse<SalesChartPoint[]>>(`/analytics/sales-chart?timeframe=${timeframe}`),
          api.get<ApiResponse<OrderDistItem[]>>('/analytics/order-distribution'),
          api.get<ApiResponse<TopProduct[]>>('/analytics/top-products?limit=5'),
          api.get<ApiResponse<Order[]>>('/analytics/recent-orders?limit=8'),
        ]);

        setOverview(overviewRes.data.data);
        setChartData(chartRes.data.data || []);
        setOrderDistribution(distRes.data.data || []);
        setTopProducts(topRes.data.data || []);
        setRecentOrders(ordersRes.data.data || []);
      } catch (err: unknown) {
        const axiosErr = err as { response?: { data?: { message?: string } } };
        setError(axiosErr.response?.data?.message || 'Failed to load dashboard metrics');
      } finally {
        setLoading(false);
      }
    },
    [timeframe]
  );

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (autoRefresh) {
      intervalRef.current = setInterval(() => void loadData(false), 30_000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [autoRefresh, loadData]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleInlineStatusChange = async (orderId: string, newStatus: string) => {
    setUpdatingId(orderId);
    try {
      await api.patch(`/orders/${orderId}/status`, { orderStatus: newStatus });
      toast.success(`Order updated to ${newStatus}`);
      void loadData(false);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || 'Failed to update order');
    } finally {
      setUpdatingId(null);
    }
  };

  const chartTickFormatter = (val: unknown) => {
    const str = String(val ?? '');
    if (timeframe === 'weekly') return `W${str.slice(5)}`;
    return str.slice(5);
  };

  const handleDownloadPdf = async () => {
    const input = document.getElementById('dashboard-content');
    if (!input || isExporting) return;

    const loadingToastId = toast.loading('Generating PDF report...');
    setIsExporting(true);

    try {
      const [{ jsPDF }, { default: html2canvas }] = await Promise.all([
        import('jspdf'),
        import('html2canvas'),
      ]);
      const canvas = await html2canvas(input, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save('shopco-dashboard-report.pdf');
      toast.success('PDF report downloaded', { id: loadingToastId });
    } catch {
      toast.error('Failed to generate PDF', { id: loadingToastId });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="admin-dashboard">
      <div className="admin-page-header">
        <div className="flex items-center gap-md">
          <button type="button" className="btn-back hide-desktop" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <div>
            <h1 className="admin-page-title">Overview</h1>
            <p className="admin-page-sub">Store performance, fulfillment pipeline, and revenue trends.</p>
          </div>
        </div>

        <div className="admin-toolbar">
          <button
            type="button"
            className={`btn btn-sm ${autoRefresh ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setAutoRefresh((r) => !r)}
            aria-pressed={autoRefresh}
          >
            <Radio size={14} aria-hidden="true" />
            {autoRefresh ? 'Live Sync: On' : 'Live Sync: Off'}
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => void loadData()}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? 'spinner' : ''} aria-hidden="true" />
            Refresh
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => void handleDownloadPdf()}
            disabled={isExporting || loading}
          >
            <Download size={14} aria-hidden="true" />
            {isExporting ? 'Exporting...' : 'Export PDF'}
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="admin-alert-error">
          <AlertCircle size={18} aria-hidden="true" />
          <span style={{ flex: 1 }}>{error}</span>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => void loadData()}>
            Retry
          </button>
        </div>
      )}

      <div id="dashboard-content">
        <div className="grid grid-cols-4 gap-md" style={{ marginBottom: '24px' }}>
          <StatCard
            title="Total Revenue"
            value={overview ? fmt(overview.totalRevenue) : '$0.00'}
            icon={<TrendingUp size={18} aria-hidden="true" />}
            bg="#0b0b0c"
            fg="#ffffff"
            loading={loading && !overview}
          />
          <StatCard
            title="Total Orders"
            value={overview ? overview.totalOrders.toLocaleString() : '0'}
            icon={<ShoppingBag size={18} aria-hidden="true" />}
            bg="#eff6ff"
            fg="#1d4ed8"
            loading={loading && !overview}
          />
          <StatCard
            title="Active Products"
            value={overview ? overview.totalProducts.toLocaleString() : '0'}
            icon={<Package size={18} aria-hidden="true" />}
            bg="#ecfdf5"
            fg="#047857"
            loading={loading && !overview}
          />
          <StatCard
            title="Customers"
            value={overview ? overview.totalCustomers.toLocaleString() : '0'}
            icon={<Users size={18} aria-hidden="true" />}
            bg="#fef3c7"
            fg="#92400e"
            loading={loading && !overview}
          />
        </div>

        <div className="grid grid-cols-3 gap-lg" style={{ marginBottom: '24px' }}>
          <div className="admin-card col-span-2">
            <div className="flex justify-between items-center flex-wrap gap-sm" style={{ marginBottom: '20px' }}>
              <h2 className="admin-card-title" style={{ margin: 0 }}>Revenue Trend</h2>
              <div className="admin-timeframe-group">
                {(['daily', 'weekly', 'monthly'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={timeframe === t}
                    onClick={() => setTimeframe(t)}
                    className={`admin-timeframe-btn${timeframe === t ? ' active' : ''}`}
                  >
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {loading && !chartData.length ? (
              <div className="skeleton" style={{ width: '100%', height: '280px' }} />
            ) : chartData.length === 0 ? (
              <div style={{ height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-gray-500)', fontSize: '0.9rem' }}>
                No paid revenue recorded for this period yet.
              </div>
            ) : (
              <div style={{ height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="revenueAreaFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0b0b0c" stopOpacity={0.14} />
                        <stop offset="95%" stopColor="#0b0b0c" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f4f4f5" />
                    <XAxis
                      dataKey="_id"
                      tickFormatter={chartTickFormatter}
                      tick={{ fontSize: 12, fill: '#71717a' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={fmtYAxis}
                      tick={{ fontSize: 12, fill: '#71717a' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(value) => [fmt(Number(value ?? 0)), 'Revenue']}
                      labelFormatter={(label) => chartTickFormatter(label)}
                      contentStyle={{
                        borderRadius: '10px',
                        border: '1px solid #18181b',
                        background: '#0b0b0c',
                        color: '#ffffff',
                        fontSize: '0.825rem',
                      }}
                      itemStyle={{ color: '#ffffff' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#0b0b0c"
                      strokeWidth={2.5}
                      fill="url(#revenueAreaFill)"
                      dot={{ r: 3, fill: '#0b0b0c', strokeWidth: 0 }}
                      activeDot={{ r: 5, fill: '#0b0b0c', strokeWidth: 2, stroke: '#fff' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="admin-card">
            <h2 className="admin-card-title">Order Status</h2>
            <OrderDistributionChart data={orderDistribution} loading={loading} />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-lg">
          <div className="admin-card col-span-1">
            <h2 className="admin-card-title">Top Products</h2>
            {loading && !topProducts.length ? (
              <div className="flex flex-col gap-sm">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="skeleton" style={{ height: '44px' }} />
                ))}
              </div>
            ) : topProducts.length === 0 ? (
              <p style={{ color: 'var(--color-gray-500)', fontSize: '0.875rem' }}>No product sales recorded yet.</p>
            ) : (
              <div className="flex flex-col">
                {topProducts.map((p, i) => (
                  <div
                    key={p._id}
                    className="flex items-center gap-sm"
                    style={{
                      padding: '10px 0',
                      borderBottom: i < topProducts.length - 1 ? '1px solid var(--color-border)' : 'none',
                    }}
                  >
                    <span
                      className="tabular-nums"
                      style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '8px',
                        background: i === 0 ? '#0b0b0c' : '#f4f4f5',
                        color: i === 0 ? '#ffffff' : '#52525b',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        flexShrink: 0,
                      }}
                    >
                      {i + 1}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: '0.875rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {p.productName}
                      </p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--color-gray-500)' }}>
                        {p.totalQuantitySold} sold
                      </p>
                    </div>
                    <span className="tabular-nums" style={{ fontWeight: 700, fontSize: '0.875rem' }}>
                      {fmt(p.totalRevenue)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="admin-card col-span-2">
            <div className="flex justify-between items-center" style={{ marginBottom: '16px' }}>
              <h2 className="admin-card-title" style={{ margin: 0 }}>Recent Orders</h2>
              <Link to="/admin/orders" style={{ fontSize: '0.825rem', color: 'var(--color-ink)', fontWeight: 600 }}>
                View All →
              </Link>
            </div>

            {loading && !recentOrders.length ? (
              <div className="flex flex-col gap-sm">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="skeleton" style={{ height: '52px' }} />
                ))}
              </div>
            ) : recentOrders.length === 0 ? (
              <p style={{ color: 'var(--color-gray-500)', fontSize: '0.875rem', padding: '12px 0' }}>
                No orders yet.
              </p>
            ) : (
              <div>
                {recentOrders.map((order) => {
                  const customerName =
                    typeof order.userId === 'object' && order.userId !== null
                      ? order.userId.userName
                      : 'Guest';
                  const currentStatus = (order.orderStatus?.toLowerCase() || 'pending') as OrderStatus;
                  const nextStatuses = ORDER_TRANSITIONS[currentStatus] || [];

                  return (
                    <div
                      key={order._id}
                      className="admin-recent-order-row"
                      style={{ opacity: updatingId === order._id ? 0.55 : 1 }}
                    >
                      <div className="flex items-center gap-sm" style={{ flex: 1, minWidth: '180px' }}>
                        <div
                          style={{
                            width: '34px',
                            height: '34px',
                            borderRadius: '9px',
                            background: 'var(--color-surface-subtle)',
                            border: '1px solid var(--color-border)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <ShoppingBag size={15} color="#52525b" aria-hidden="true" />
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <p style={{ fontWeight: 600, fontSize: '0.875rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {customerName}
                          </p>
                          <p style={{ fontSize: '0.75rem', color: 'var(--color-gray-500)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Clock size={11} aria-hidden="true" />
                            {new Date(order.createdAt).toLocaleDateString()}
                            <button
                              type="button"
                              aria-label="Copy Order ID"
                              onClick={async () => {
                                const ok = await copyToClipboard(order._id);
                                if (ok) {
                                  setCopiedOrderId(order._id);
                                  if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
                                  copyTimerRef.current = setTimeout(() => setCopiedOrderId(null), 2000);
                                }
                              }}
                              style={{ padding: '2px', color: 'var(--color-gray-500)', marginLeft: '2px' }}
                              title="Copy Order ID"
                            >
                              {copiedOrderId === order._id ? <Check size={11} /> : <Copy size={11} />}
                            </button>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-sm" style={{ flexShrink: 0 }}>
                        <span className="tabular-nums" style={{ fontWeight: 700, fontSize: '0.875rem' }}>
                          ${Number(order.total || 0).toFixed(2)}
                        </span>
                        <select
                          aria-label={`Order status for ${customerName}`}
                          value={currentStatus}
                          onChange={(e) => void handleInlineStatusChange(order._id, e.target.value)}
                          disabled={updatingId === order._id || nextStatuses.length === 0}
                          className={`status-badge ${currentStatus}`}
                          style={{ border: 'none', cursor: nextStatuses.length === 0 ? 'default' : 'pointer', minWidth: '96px' }}
                        >
                          <option value={currentStatus}>
                            {currentStatus.charAt(0).toUpperCase() + currentStatus.slice(1)}
                          </option>
                          {nextStatuses.map((status) => (
                            <option key={status} value={status}>
                              {status.charAt(0).toUpperCase() + status.slice(1)}
                            </option>
                          ))}
                        </select>
                        <Link
                          to={`/admin/orders/${order._id}`}
                          className="admin-icon-btn"
                          aria-label={`View order details for ${customerName}`}
                          title="View Details"
                        >
                          <ExternalLink size={14} aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
