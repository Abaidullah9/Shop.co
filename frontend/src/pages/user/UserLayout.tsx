import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { User, PackageOpen, MapPin, LogOut, ShoppingBag } from 'lucide-react';
import './User.css';

const UserLayout = () => {
  const { user, logout, isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (!user) return null;

  const initials =
    user.userName
      ?.split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'U';

  const handleLogout = async () => {
    await logout();
    navigate('/auth/login');
  };

  return (
    <div className="container user-layout">
      <aside className="user-sidebar" aria-label="Account navigation">
        <div className="user-greeting">
          <div className="profile-avatar" style={{ width: '48px', height: '48px', fontSize: '1.1rem', marginBottom: '12px' }}>
            {initials}
          </div>
          <div className="user-greeting-name">{user.userName}</div>
          <div className="user-greeting-sub">{user.userEmail}</div>
        </div>

        <div className="user-sidebar-title">Account</div>
        <nav className="user-nav flex flex-col">
          <Link to="/profile" className={`user-nav-item ${location.pathname === '/profile' ? 'active' : ''}`}>
            <User size={18} aria-hidden="true" /> Profile
          </Link>
          <Link to="/profile/orders" className={`user-nav-item ${location.pathname.includes('/profile/orders') ? 'active' : ''}`}>
            <PackageOpen size={18} aria-hidden="true" /> Orders
          </Link>
          <Link to="/profile/addresses" className={`user-nav-item ${location.pathname.includes('/profile/addresses') ? 'active' : ''}`}>
            <MapPin size={18} aria-hidden="true" /> Addresses
          </Link>
          {isAdmin && (
            <Link to="/admin" className="user-nav-item" style={{ marginTop: 'auto' }}>
              <PackageOpen size={18} aria-hidden="true" /> Admin Dashboard
            </Link>
          )}
          <Link to="/shop" className="user-nav-item">
            <ShoppingBag size={18} aria-hidden="true" /> Continue Shopping
          </Link>
          <button type="button" className="user-nav-item logout-btn" onClick={() => void handleLogout()}>
            <LogOut size={18} aria-hidden="true" /> Logout
          </button>
        </nav>
      </aside>

      {/* Section (StorefrontLayout already provides <main>) */}
      <section className="user-main" aria-label="Account details">
        <Outlet />
      </section>
    </div>
  );
};

export default UserLayout;
