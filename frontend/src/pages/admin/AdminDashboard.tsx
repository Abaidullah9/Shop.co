import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  TrendingUp, ShoppingBag, Users, Package, RefreshCw,
  ChevronUp, ChevronDown, Clock, AlertCircle, ExternalLink, Copy, Check
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import type { ApiResponse, Order, OrderStatus } from '@shared/types';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

// ── Types ──
interface OverviewData {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  totalProducts: number;
}

interface SalesChartPoint {
  _id: string;    // date string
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

// ── Colors ──
const STATUS_COLORS: Record<string, string> = {
  pending: '#f59e0b',
  processing: '#3b82f6',
  shipped: '#8b5cf6',
  delivered: '#10b981',
  cancelled: '#ef4444',
  returned: '#6b7280',
};

const CHART_COLORS = ['#4f46e5', '#0891b2', '#059669', '#dc2626', '#d97706', '#7c3aed'];

// ── Helper: short currency format ──
const fmt = (n: number) => {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${n.toFixed(2)}`;
};

// ── Skeleton blocks ──
const Skeleton = ({ width = '100%', height = '20px', style }: { width?: string | number; height?: string | number; style?: React.CSSProperties }) => (
  <div className="skeleton" style={{ width, height, borderRadius: '8px', ...style }} />
);

// ══════════════════════════════════════════════════
//  Stat Card
// ══════════════════════════════════════════════════
const StatCard = ({
  title, value, icon, color, loading, trend, trendLabel
}: {
  title: string; value: string; icon: React.ReactNode; color: string;
  loading?: boolean; trend?: number; trendLabel?: string;
}) => (
  <div className="admin-stat-card" style={{ animation: 'slideUp 0.4s ease-out' }}>
    {loading ? (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <Skeleton width="80px" height="14px" />
        <Skeleton width="120px" height="32px" />
      </div>
    ) : (
      <>
        <div className="flex justify-between items-center" style={{ marginBottom: '12px' }}>
          <p style={{ fontSize: '0.8rem', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            {title}
          </p>
          <div style={{ background: color, padding: '10px', borderRadius: '12px', color: '#fff', display: 'flex', flexShrink: 0 }}>
            {icon}
          </div>
        </div>
        <h2 className="stat-value" style={{ fontSize: '1.75rem', marginBottom: trend !== undefined ? '4px' : 0 }}>
          {value}
        </h2>
        {trend !== undefined && (
          <div className="flex items-center gap-xs" style={{ fontSize: '0.78rem', color: trend >= 0 ? '#10b981' : '#ef4444' }}>
            {trend >= 0 ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            <span style={{ fontWeight: 600 }}>{Math.abs(trend).toFixed(1)}%</span>
            {trendLabel && <span style={{ color: '#9ca3af' }}>{trendLabel}</span>}
          </div>
        )}
      </>
    )}
  </div>
);

// ── Donut chart ──
const OrderDistributionChart = ({ data, loading }: { data: OrderDistItem[]; loading: boolean }) => {
  if (loading) return <div style={{ padding: '24px', textAlign: 'center' }}><Skeleton width="100%" height="240px" /></div>;
  if (data.length === 0) return <div style={{ padding: '32px', textAlign: 'center', color: '#9ca3af' }}>No order data</div>;

  const total = data.reduce((s, d) => s + d.count, 0);
  return (
    <div style={{ height: 280 }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="count"
            nameKey="_id"
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={3}
            stroke="none"
          >
            {data.map((entry) => (
              <Cell key={entry._id} fill={STATUS_COLORS[entry._id] || '#9ca3af'} />
            ))}
          </Pie>
          <Tooltip formatter={(value: number) => [`${value} (${((value / total) * 100).toFixed(0)}%)`, 'Orders']} />
          <Legend
            verticalAlign="bottom"
            iconType="circle"
            iconSize={10}
            formatter={(value: string) => (
              <span style={{ fontSize: '0.78rem', color: '#6b7280', textTransform: 'capitalize' }}>{value}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

// ══════════════════════════════════════════════════
//  Main Dashboard Component
// ══════════════════════════════════════════════════
const AdminDashboard = () => {
  // Data states
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [chartData, setChartData] = useState<SalesChartPoint[]>([]);
  const [orderDistribution, setOrderDistribution] = useState<OrderDistItem[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);

  // UI states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [timeframe, setTimeframe] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [autoRefresh, setAutoRefresh] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const navigate = useNavigate();

  // ── Fetch all data ──
  const loadData = useCallback(async (showLoader = true) => {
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
      setChartData(chartRes.data.data);
      setOrderDistribution(distRes.data.data);
      setTopProducts(topRes.data.data);
      setRecentOrders(ordersRes.data.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, [timeframe]);

  // Initial load
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Auto-refresh
  useEffect(() => {
    if (autoRefresh) {
      intervalRef.current = setInterval(() => loadData(false), 30_000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [autoRefresh, loadData]);

  // ── Dashboard-level state for inline interactions ──
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const handleInlineStatusChange = async (orderId: string, newStatus: string) => {
    setUpdatingId(orderId);
    try {
      await api.patch(`/orders/${orderId}/status`, { orderStatus: newStatus });
      toast.success(`Order updated to ${newStatus}`);
      loadData(false);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update');
    } finally {
      setUpdatingId(null);
    }
  };

  // ── Revenue chart ──
  const chartTickFormatter = (val: string) => {
    if (timeframe === 'monthly') return val.slice(5);              // "2025-06" → "06"
    if (timeframe === 'weekly') return `W${val.slice(5)}`;        // "2025-23" → "W23"
    return val.slice(5);                                          // "2025-06-15" → "06-15"
  };

  const [isExporting, setIsExporting] = useState(false);

  const handleDownloadPdf = async () => {
    const input = document.getElementById('dashboard-content');
    if (!input) return;
    
    const loadingToastId = toast.loading('Generating PDF...');
    setIsExporting(true);
    
    setTimeout(async () => {
      try {
        const canvas = await html2canvas(input, { scale: 2 });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save('dashboard-report.pdf');
        toast.success('PDF downloaded successfully!', { id: loadingToastId });
      } catch (err) {
        console.error('Failed to generate PDF', err);
        toast.error('Failed to generate PDF', { id: loadingToastId });
      } finally {
        setIsExporting(false);
      }
    }, 100);
  };

  return (
    <div className="admin-dashboard">
      {/* Header */}
      <div className="flex justify-between items-center flex-wrap" style={{ gap: '12px', marginBottom: '28px' }}>
        <div className="flex items-center gap-md">
          <button className="btn-back hide-desktop" style={{ alignSelf: 'flex-start' }} onClick={() => navigate(-1)}>
            ← Back
          </button>
          <div>
            <h1 className="admin-page-title" style={{ marginBottom: 0 }}>Dashboard</h1>
            <p className="admin-page-sub" style={{ marginBottom: 0, marginTop: '4px' }}>
              Welcome back. Here's what's happening today.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-md">
          <button
            className="btn btn-outline"
            style={{ padding: '8px 16px', fontSize: '0.85rem' }}
            onClick={() => setAutoRefresh(r => !r)}
            title={autoRefresh ? 'Auto-refresh on' : 'Auto-refresh off'}
          >
            <RefreshCw size={14} className={autoRefresh ? 'spinner' : ''} />
            {autoRefresh ? 'Auto' : 'Refresh'}
          </button>
          <button
            className="btn btn-outline"
            style={{ padding: '8px 16px', fontSize: '0.85rem' }}
            onClick={() => loadData()}
            disabled={loading}
          >
            Refresh Now
          </button>
          <button
            className="btn btn-primary"
            style={{ padding: '8px 16px', fontSize: '0.85rem' }}
            onClick={handleDownloadPdf}
          >
            Download PDF
          </button>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div style={{
          padding: '16px 20px', background: '#fef2f2', border: '1px solid #fecaca',
          borderRadius: '12px', marginBottom: '24px', display: 'flex',
          alignItems: 'center', gap: '10px', color: '#991b1b', fontSize: '0.9rem'
        }}>
          <AlertCircle size={18} />
          <span style={{ flex: 1 }}>{error}</span>
          <button className="btn btn-outline" style={{ padding: '6px 14px', fontSize: '0.8rem' }} onClick={() => loadData()}>
            Retry
          </button>
        </div>
      )}

      <div id="dashboard-content">
        {/* ── Overview Cards ── */}
        <div className="grid grid-cols-4 gap-md" style={{ marginBottom: '28px' }}>
        <StatCard
          title="Total Revenue"
          value={overview ? fmt(overview.totalRevenue) : '$0'}
          icon={<TrendingUp size={20} />}
          color="#4f46e5"
          loading={loading && !overview}
        />
        <StatCard
          title="Total Orders"
          value={overview ? overview.totalOrders.toLocaleString() : '0'}
          icon={<ShoppingBag size={20} />}
          color="#0891b2"
          loading={loading && !overview}
        />
        <StatCard
          title="Active Products"
          value={overview ? overview.totalProducts.toLocaleString() : '0'}
          icon={<Package size={20} />}
          color="#059669"
          loading={loading && !overview}
        />
        <StatCard
          title="Customers"
          value={overview ? overview.totalCustomers.toLocaleString() : '0'}
          icon={<Users size={20} />}
          color="#dc2626"
          loading={loading && !overview}
        />
      </div>

      {/* ── Charts Row ── */}
      <div className="grid grid-cols-3 gap-lg" style={{ marginBottom: '28px' }}>
        {/* Revenue Chart (col-span-2) */}
        <div className="admin-card col-span-2" style={{
          background: '#fff', borderRadius: '16px', border: '1px solid #e5e7eb',
          padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
          animation: 'slideUp 0.5s ease-out'
        }}>
          <div className="flex justify-between items-center" style={{ marginBottom: '20px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Revenue Trend</h3>
            <div className="flex gap-sm">
              {(['daily', 'weekly', 'monthly'] as const).map(t => (
                <button
                  key={t}
                  onClick={() => setTimeframe(t)}
                  style={{
                    padding: '4px 14px', borderRadius: '9999px', fontSize: '0.78rem',
                    fontWeight: 600, cursor: 'pointer', border: 'none',
                    background: timeframe === t ? '#111827' : '#f3f4f6',
                    color: timeframe === t ? '#fff' : '#6b7280',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {loading && !chartData.length ? (
            <Skeleton width="100%" height="300px" />
          ) : chartData.length === 0 ? (
            <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af' }}>
              No revenue data yet
            </div>
          ) : isExporting ? (
            <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af' }}>
              Chart hidden for PDF export
            </div>
          ) : (
            <div style={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                  <XAxis
                    dataKey="_id"
                    tickFormatter={chartTickFormatter}
                    tick={{ fontSize: 12, fill: '#9ca3af' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}k`}
                    tick={{ fontSize: 12, fill: '#9ca3af' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value: number) => [fmt(value), 'Revenue']}
                    labelFormatter={chartTickFormatter}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #e5e7eb', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="#4f46e5"
                    strokeWidth={3}
                    dot={{ r: 3, fill: '#4f46e5', strokeWidth: 0 }}
                    activeDot={{ r: 6, fill: '#4f46e5', strokeWidth: 2, stroke: '#fff' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Order Distribution (col-span-1) */}
        <div className="admin-card" style={{
          background: '#fff', borderRadius: '16px', border: '1px solid #e5e7eb',
          padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
          animation: 'slideUp 0.5s ease-out',
          animationDelay: '0.1s', animationFillMode: 'both'
        }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '16px' }}>Order Status</h3>
          {isExporting ? (
            <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af' }}>
              Chart hidden for PDF export
            </div>
          ) : (
            <OrderDistributionChart data={orderDistribution} loading={loading} />
          )}
        </div>
      </div>

      {/* ── Bottom Row: Top Products + Recent Orders ── */}
      <div className="grid grid-cols-3 gap-lg">
        {/* Top Products */}
        <div className="admin-card col-span-1" style={{
          background: '#fff', borderRadius: '16px', border: '1px solid #e5e7eb',
          padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
          animation: 'slideUp 0.5s ease-out',
          animationDelay: '0.2s', animationFillMode: 'both'
        }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '16px' }}>Top Products</h3>
          {loading && !topProducts.length ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} height="48px" />)}
            </div>
          ) : topProducts.length === 0 ? (
            <p style={{ color: '#9ca3af', fontSize: '0.9rem' }}>No sales data yet.</p>
          ) : (
            <div className="flex flex-col">
              {topProducts.map((p, i) => (
                <div key={p._id} className="flex items-center gap-sm" style={{
                  padding: '10px 0',
                  borderBottom: i < topProducts.length - 1 ? '1px solid #f3f4f6' : 'none'
                }}>
                  <span style={{
                    width: '24px', height: '24px', borderRadius: '50%',
                    background: i < 3 ? CHART_COLORS[i] : '#f3f4f6',
                    color: i < 3 ? '#fff' : '#6b7280',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.75rem', fontWeight: 700, flexShrink: 0
                  }}>{i + 1}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: '0.875rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {p.productName}
                    </p>
                    <p style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{p.totalQuantitySold} sold</p>
                  </div>
                  <span style={{ fontWeight: 700, fontSize: '0.875rem' }}>{fmt(p.totalRevenue)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Orders (col-span-2) */}
        <div className="admin-card col-span-2" style={{
          background: '#fff', borderRadius: '16px', border: '1px solid #e5e7eb',
          padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
          animation: 'slideUp 0.5s ease-out',
          animationDelay: '0.3s', animationFillMode: 'both'
        }}>
          <div className="flex justify-between items-center" style={{ marginBottom: '16px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Recent Orders</h3>
            <Link to="/admin/orders" style={{ fontSize: '0.85rem', color: '#4f46e5', fontWeight: 600 }}>View All →</Link>
          </div>

          {loading && !recentOrders.length ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} height="52px" />)}
            </div>
          ) : recentOrders.length === 0 ? (
            <p style={{ color: '#9ca3af', fontSize: '0.9rem', padding: '16px 0' }}>No recent orders.</p>
          ) : (
            <div className="flex flex-col">
              {recentOrders.map(order => (
                <div key={order._id} className="flex justify-between items-center" style={{
                  padding: '10px 0',
                  borderBottom: '1px solid #f3f4f6',
                  opacity: updatingId === order._id ? 0.6 : 1,
                  transition: 'opacity 0.2s'
                }}>
                  <div className="flex items-center gap-md" style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      width: '36px', height: '36px', borderRadius: '10px',
                      background: '#f3f4f6', display: 'flex', alignItems: 'center',
                      justifyContent: 'center', flexShrink: 0
                    }}>
                      <ShoppingBag size={16} color="#6b7280" />
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <p style={{ fontWeight: 600, fontSize: '0.875rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {(order as any).userId?.userName || 'Guest'}
                      </p>
                      <p style={{ fontSize: '0.75rem', color: '#9ca3af', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={11} />
                        {new Date(order.createdAt).toLocaleDateString()}
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(order._id);
                            setCopiedOrderId(order._id);
                            setTimeout(() => setCopiedOrderId(null), 2000);
                          }}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px', color: '#9ca3af', marginLeft: '4px' }}
                          title="Copy Order ID"
                        >
                          {copiedOrderId === order._id ? <Check size={11} /> : <Copy size={11} />}
                        </button>
                      </p>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <p style={{ fontWeight: 700, fontSize: '0.875rem' }}>${order.total.toFixed(2)}</p>
                    <select
                      value={order.orderStatus}
                      onChange={(e) => handleInlineStatusChange(order._id, e.target.value)}
                      disabled={updatingId === order._id}
                      style={{
                        fontSize: '0.7rem', padding: '2px 6px', borderRadius: '9999px',
                        border: 'none', cursor: 'pointer', outline: 'none',
                        background: order.orderStatus?.toLowerCase() === 'pending' ? '#fef3c7' :
                                    order.orderStatus?.toLowerCase() === 'processing' ? '#dbeafe' :
                                    order.orderStatus?.toLowerCase() === 'shipped' ? '#ede9fe' :
                                    order.orderStatus?.toLowerCase() === 'delivered' ? '#d1fae5' :
                                    order.orderStatus?.toLowerCase() === 'cancelled' ? '#fee2e2' : '#f3f4f6',
                        color: order.orderStatus?.toLowerCase() === 'pending' ? '#d97706' :
                               order.orderStatus?.toLowerCase() === 'processing' ? '#2563eb' :
                               order.orderStatus?.toLowerCase() === 'shipped' ? '#7c3aed' :
                               order.orderStatus?.toLowerCase() === 'delivered' ? '#059669' :
                               order.orderStatus?.toLowerCase() === 'cancelled' ? '#dc2626' : '#6b7280',
                        fontWeight: 600, minWidth: '90px', textAlign: 'center',
                        WebkitAppearance: 'none', MozAppearance: 'none',
                        backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'12\'%3E%3Cpath d=\'M2 4l4 4 4-4\' fill=\'none\' stroke=\'%23666\' stroke-width=\'1.5\'/%3E%3C/svg%3E")',
                        backgroundRepeat: 'no-repeat', backgroundPosition: 'right 6px center',
                        paddingRight: '20px'
                      }}
                    >
                      <option value="pending">Pending</option>
                      <option value="processing">Processing</option>
                      <option value="shipped">Shipped</option>
                      <option value="delivered">Delivered</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    <Link to={`/admin/orders/${order._id}`} style={{ color: '#9ca3af' }} title="View Details">
                      <ExternalLink size={14} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
