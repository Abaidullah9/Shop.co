import { Outlet, Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { User, PackageOpen, MapPin, LogOut, ShoppingBag } from 'lucide-react';
import './User.css';

const UserLayout = () => {
  const { user, isLoading, logout, isAdmin } = useAuth();
  const location = useLocation();

  if (isLoading) return <div className="container" style={{ padding: '100px 0', textAlign: 'center' }}>Loading...</div>;

  if (!user) {
    return <Navigate to="/auth/login" replace />;
  }

  const initials = user.userName?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';

  return (
    <div className="container user-layout">
      {/* Sidebar */}
      <aside className="user-sidebar">
        <div className="user-greeting">
          <div className="profile-avatar" style={{ width: '48px', height: '48px', fontSize: '1.1rem', marginBottom: '12px' }}>
            {initials}
          </div>
          <div className="user-greeting-name">{user.userName}</div>
          <div className="user-greeting-sub">{user.userEmail}</div>
        </div>
        
        <div className="user-sidebar-title">Account</div>
        <nav className="user-nav flex flex-col">
          <Link 
            to="/profile" 
            className={`user-nav-item ${location.pathname === '/profile' ? 'active' : ''}`}
          >
            <User size={18} /> Profile
          </Link>
          <Link 
            to="/profile/orders" 
            className={`user-nav-item ${location.pathname.includes('/profile/orders') ? 'active' : ''}`}
          >
            <PackageOpen size={18} /> Orders
          </Link>
          <Link 
            to="/profile/addresses" 
            className={`user-nav-item ${location.pathname.includes('/profile/addresses') ? 'active' : ''}`}
          >
            <MapPin size={18} /> Addresses
          </Link>
          {isAdmin && (
            <Link to="/admin" className="user-nav-item" style={{ marginTop: 'auto' }}>
              <PackageOpen size={18} /> Admin Dashboard
            </Link>
          )}
          <Link to="/shop" className="user-nav-item">
            <ShoppingBag size={18} /> Continue Shopping
          </Link>
          <button className="user-nav-item logout-btn" onClick={logout}>
            <LogOut size={18} /> Logout
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="user-main">
        <Outlet />
      </main>
    </div>
  );
};

export default UserLayout;
