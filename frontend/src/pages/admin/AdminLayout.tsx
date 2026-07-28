import { useState } from 'react';
import { Outlet, Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LayoutDashboard, Package, Tag, Settings, LogOut, ShoppingCart, Users, Percent, Menu, X, Store, MessageSquare } from 'lucide-react';
import './Admin.css';

const AdminLayout = () => {
  const { user, isLoading, logout, isAdmin } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const closeSidebar = () => setSidebarOpen(false);

  if (isLoading) return (
    <div style={{ display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif' }}>
      Loading admin panel...
    </div>
  );

  // Redirect if not logged in or not admin
  if (!user || !isAdmin) {
    return <Navigate to="/auth/login" replace />;
  }

  const navItems = [
    { to: '/admin', label: 'Dashboard', icon: <LayoutDashboard size={18} />, exact: true },
    { to: '/admin/orders', label: 'Orders', icon: <ShoppingCart size={18} /> },
    { to: '/admin/products', label: 'Products', icon: <Package size={18} /> },
    { to: '/admin/attributes', label: 'Attributes', icon: <Settings size={18} /> },
    { to: '/admin/coupons', label: 'Coupons', icon: <Tag size={18} /> },
    { to: '/admin/sales', label: 'Sales', icon: <Percent size={18} /> },
    { to: '/admin/reviews', label: 'Reviews', icon: <MessageSquare size={18} /> },
    { to: '/admin/users', label: 'Customers', icon: <Users size={18} /> },
  ];

  return (
    <div className="admin-layout">
      {/* Mobile sidebar overlay */}
      <div
        className={`admin-sidebar-overlay${sidebarOpen ? ' show' : ''}`}
        onClick={closeSidebar}
      />

      {/* Sidebar */}
      <aside className={`admin-sidebar${sidebarOpen ? ' open' : ''}`}>
        <Link to="/admin" className="admin-brand" style={{ textDecoration: 'none' }} onClick={closeSidebar}>
          <span className="admin-brand-logo">S</span>
          <div>
            <h2 className="admin-brand-name">SHOP.CO</h2>
            <p className="admin-brand-sub">Admin Panel</p>
          </div>
        </Link>

        <nav className="admin-nav">
          {navItems.map(item => {
            const isActive = item.exact
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`admin-nav-item ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="admin-sidebar-footer">
          <Link to="/" className="admin-nav-item" onClick={closeSidebar} style={{ textDecoration: 'none', marginBottom: '8px' }}>
            <Store size={18} />
            <span>Visit Storefront</span>
          </Link>
          <div className="admin-user-info">
            <div className="admin-user-avatar">
              {user.userName?.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="admin-user-name">{user.userName}</p>
              <p className="admin-user-email">{user.userEmail}</p>
            </div>
          </div>
          <button className="admin-logout-btn" onClick={() => { logout(); closeSidebar(); }}>
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="admin-main">
        {/* Mobile top bar */}
        <div className="admin-topbar">
          <button className="admin-mobile-toggle" onClick={() => setSidebarOpen(o => !o)}>
            {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <span className="admin-topbar-title">SHOP.CO Admin</span>
          <div style={{ width: 40 }} /> {/* Spacer for centering */}
        </div>

        <div className="admin-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
