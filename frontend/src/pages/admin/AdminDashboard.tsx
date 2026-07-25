import { useState, useEffect } from 'react';
import { TrendingUp, ShoppingBag, Users, Package } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../../services/api';

const AdminDashboard = () => {
  const [stats, setStats] = useState({ totalRevenue: 0, totalOrders: 0, totalCustomers: 0, totalProducts: 0 });
  const [chartData, setChartData] = useState([]);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  
  useEffect(() => {
    const loadData = async () => {
      try {
        const [overviewRes, chartRes, ordersRes] = await Promise.all([
          api.get('/analytics/overview'),
          api.get('/analytics/sales-chart?days=30'),
          api.get('/analytics/recent-orders')
        ]);
        setStats(overviewRes.data.data);
        setChartData(chartRes.data.data);
        setRecentOrders(ordersRes.data.data);
      } catch (err) { console.error("Analytics Error", err); }
    };
    loadData();
  }, []);

  const StatCard = ({ title, value, icon, color }: any) => (
    <div className="admin-stat-card">
      <div className="flex justify-between items-center">
        <div><p>{title}</p><h2 className="stat-value">{typeof value === 'number' ? value.toLocaleString() : value}</h2></div>
        <div style={{background: color, padding: 12, borderRadius: 12, color: '#fff'}}>{icon}</div>
      </div>
    </div>
  );

  return (
    <div>
      <h1 className="admin-page-title">Dashboard Overview</h1>
      <div className="grid grid-cols-4 gap-lg" style={{marginBottom: 32}}>
        <StatCard title="Total Revenue" value={`$${stats.totalRevenue?.toFixed(2) || '0.00'}`} icon={<TrendingUp />} color="#4f46e5" />
        <StatCard title="Total Orders" value={stats.totalOrders || 0} icon={<ShoppingBag />} color="#0891b2" />
        <StatCard title="Active Products" value={stats.totalProducts || 0} icon={<Package />} color="#059669" />
        <StatCard title="Customers" value={stats.totalCustomers || 0} icon={<Users />} color="#dc2626" />
      </div>

      <div className="grid grid-cols-3 gap-lg" style={{marginBottom: 32}}>
        <div className="col-span-2 admin-card" style={{ padding: 24, backgroundColor: '#fff', borderRadius: 12 }}>
          <h3 style={{ marginBottom: 24 }}>Revenue (Last 30 Days)</h3>
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip formatter={(value) => `$${value}`} />
                <Line type="monotone" dataKey="revenue" stroke="#4f46e5" strokeWidth={3} dot={{r: 4}} activeDot={{r: 6}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="col-span-1 admin-card" style={{ padding: 24, backgroundColor: '#fff', borderRadius: 12 }}>
          <h3 style={{ marginBottom: 24 }}>Recent Orders</h3>
          <div className="flex flex-col gap-md">
            {recentOrders.map(order => (
              <div key={order._id} className="flex justify-between items-center" style={{ paddingBottom: 16, borderBottom: '1px solid #f1f5f9' }}>
                <div>
                  <p style={{ fontWeight: 500, fontSize: '0.95rem' }}>{order.userId?.userName || 'Guest'}</p>
                  <p style={{ fontSize: '0.85rem', color: '#64748b' }}>{new Date(order.createdAt).toLocaleDateString()}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ fontWeight: 600 }}>${order.total.toFixed(2)}</p>
                  <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: 12, backgroundColor: order.orderStatus === 'Pending' ? '#fef3c7' : '#d1fae5', color: order.orderStatus === 'Pending' ? '#d97706' : '#059669' }}>
                    {order.orderStatus}
                  </span>
                </div>
              </div>
            ))}
            {recentOrders.length === 0 && <p style={{color: '#64748b'}}>No recent orders found.</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
