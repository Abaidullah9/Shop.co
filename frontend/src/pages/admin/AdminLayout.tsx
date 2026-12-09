import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Package,
  Tag,
  Settings,
  LogOut,
  ShoppingCart,
  Users,
  Percent,
  Menu,
  X,
  Store,
  MessageSquare,
} from 'lucide-react';
import './Admin.css';

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const closeSidebar = () => setSidebarOpen(false);

  useEffect(() => {
    if (!sidebarOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [sidebarOpen]);

  if (!user) return null;

  const navItems = [
    { to: '/admin', label: 'Dashboard', icon: <LayoutDashboard size={17} aria-hidden="true" />, exact: true },
    { to: '/admin/orders', label: 'Orders', icon: <ShoppingCart size={17} aria-hidden="true" /> },
    { to: '/admin/products', label: 'Products', icon: <Package size={17} aria-hidden="true" /> },
    { to: '/admin/attributes', label: 'Attributes', icon: <Settings size={17} aria-hidden="true" /> },
    { to: '/admin/coupons', label: 'Coupons', icon: <Tag size={17} aria-hidden="true" /> },
    { to: '/admin/sales', label: 'Sales', icon: <Percent size={17} aria-hidden="true" /> },
    { to: '/admin/reviews', label: 'Reviews', icon: <MessageSquare size={17} aria-hidden="true" /> },
    { to: '/admin/users', label: 'Customers', icon: <Users size={17} aria-hidden="true" /> },
  ];

  const handleLogout = async () => {
    closeSidebar();
    await logout();
    navigate('/auth/login');
  };

  const initials =
    user.userName
      ?.split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'A';

  return (
    <div className="admin-layout">
      <div
        aria-hidden="true"
        className={`admin-sidebar-overlay${sidebarOpen ? ' show' : ''}`}
        onClick={closeSidebar}
      />

      <aside className={`admin-sidebar${sidebarOpen ? ' open' : ''}`} aria-label="Admin navigation">
        <Link to="/admin" className="admin-brand" onClick={closeSidebar}>
          <span className="admin-brand-logo" aria-hidden="true">S</span>
          <div>
            <h2 className="admin-brand-name">SHOP.CO</h2>
            <p className="admin-brand-sub">Operations Console</p>
          </div>
        </Link>

        <nav className="admin-nav">
          {navItems.map((item) => {
            const isActive = item.exact
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={isActive ? 'page' : undefined}
                className={`admin-nav-item${isActive ? ' active' : ''}`}
                onClick={closeSidebar}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="admin-sidebar-footer">
          <Link to="/" className="admin-nav-item" onClick={closeSidebar}>
            <Store size={17} aria-hidden="true" />
            <span>View Storefront</span>
          </Link>
          <div className="admin-user-info">
            <div className="admin-user-avatar" aria-hidden="true">{initials}</div>
            <div className="admin-user-meta">
              <p className="admin-user-name">{user.userName}</p>
              <p className="admin-user-email">{user.userEmail}</p>
            </div>
          </div>
          <button type="button" className="admin-logout-btn" onClick={() => void handleLogout()}>
            <LogOut size={15} aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <div className="admin-topbar">
          <button
            type="button"
            className="admin-mobile-toggle"
            aria-label={sidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen((o) => !o)}
          >
            {sidebarOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
          <span className="admin-topbar-title">SHOP.CO ADMIN</span>
          <div style={{ width: 38 }} aria-hidden="true" />
        </div>

        <div className="admin-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
