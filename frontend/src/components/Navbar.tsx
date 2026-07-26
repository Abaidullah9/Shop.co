import { useState } from 'react';
import { Search, ShoppingCart, User, LogOut, Menu, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import './Navbar.css';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isBannerVisible, setIsBannerVisible] = useState(true);
  const navigate = useNavigate();

  const cartCount = cart?.products?.reduce(
    (sum: number, p: any) => sum + (p.quantityOrderedByUser || 0),
    0
  ) || 0;

  const [searchQuery, setSearchQuery] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
      setMobileSearchOpen(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="navbar-wrapper">
      {/* Top Banner */}
      {isBannerVisible && (
        <div className="top-banner">
          <div className="container top-banner-inner">
            <p>
              Sign up and get 20% off to your first order.{' '}
              <Link to="/auth/register" className="signup-link">Sign Up Now</Link>
            </p>
            <button
              className="banner-close"
              aria-label="Close banner"
              onClick={() => setIsBannerVisible(false)}
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Main Navbar */}
      <nav className="main-nav">
        <div className="container main-nav-inner">
          {/* Left: hamburger + logo + links */}
          <div className="nav-left">
            <button
              className="mobile-menu-btn"
              onClick={() => setIsMobileMenuOpen((o) => !o)}
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>

            <Link to="/" className="brand-logo">
              <span>SHOP.CO</span>
            </Link>

            <ul className={`nav-links${isMobileMenuOpen ? ' mobile-active' : ''}`}>
              <button className="hide-desktop" onClick={() => setIsMobileMenuOpen(false)} style={{ position: 'absolute', top: '24px', right: '24px', padding: '8px' }} aria-label="Close menu">
                <X size={24} />
              </button>
              <li><Link to="/shop" onClick={() => setIsMobileMenuOpen(false)}>Shop</Link></li>
              <li><Link to="/shop?sale=true" onClick={() => setIsMobileMenuOpen(false)}>On Sale</Link></li>
              <li><Link to="/shop?new=true" onClick={() => setIsMobileMenuOpen(false)}>New Arrivals</Link></li>
              <li><Link to="/#brands" onClick={() => setIsMobileMenuOpen(false)}>Brands</Link></li>
            </ul>
          </div>

          {/* Right: search + icons */}
          <div className="nav-right">
            {/* Mobile search trigger */}
            <button
              className="mobile-search-btn"
              onClick={() => setMobileSearchOpen(true)}
              aria-label="Open search"
            >
              <Search size={20} />
            </button>

            {/* Desktop search bar */}
            <form className="search-bar" onSubmit={handleSearchSubmit}>
              <Search size={18} className="search-icon" />
              <input 
                type="text" 
                placeholder="Search for products..." 
                className="search-input" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </form>

            {/* Mobile search overlay */}
            {mobileSearchOpen && (
              <>
                <div
                  style={{
                    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)',
                    zIndex: 9997, animation: 'fadeIn 0.15s ease-out'
                  }}
                  onClick={() => setMobileSearchOpen(false)}
                />
                <div className="mobile-search-overlay">
                  <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '8px', flex: 1 }}>
                    <input
                      type="text"
                      placeholder="Search products..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      autoFocus
                    />
                    <button type="submit" className="btn btn-primary btn-sm">Go</button>
                  </form>
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() => { setMobileSearchOpen(false); setSearchQuery(''); }}
                  >
                    <X size={16} />
                  </button>
                </div>
              </>
            )}

            <div className="nav-icons">
              <Link to="/cart" className="cart-icon-wrapper" aria-label="Cart">
                <ShoppingCart size={24} />
                {cartCount > 0 && (
                  <span className="cart-badge">{cartCount > 99 ? '99+' : cartCount}</span>
                )}
              </Link>

              {user ? (
                <>
                  <Link to="/profile" aria-label="Profile"><User size={24} /></Link>
                  <button onClick={handleLogout} aria-label="Logout"><LogOut size={24} /></button>
                </>
              ) : (
                <Link to="/auth/login" aria-label="Login"><User size={24} /></Link>
              )}
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
