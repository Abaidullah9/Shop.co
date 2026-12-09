import { useState, useEffect } from 'react';
import { Search, ShoppingBag, User, Menu, X, ShieldCheck } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import type { CartItem } from '@shared/types';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import './Navbar.css';

const BANNER_STORAGE_KEY = 'shopco_guest_banner_dismissed';

const Navbar = () => {
  const { user, isAdmin } = useAuth();
  const { cart } = useCart();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isBannerDismissed, setIsBannerDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(BANNER_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const navigate = useNavigate();

  const cartCount =
    cart?.products?.reduce((sum: number, p: CartItem) => sum + (p.quantityOrderedByUser || 0), 0) || 0;

  const userInitials = user?.userName
    ? user.userName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : '';

  useEffect(() => {
    if (!mobileSearchOpen && !isMobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileSearchOpen(false);
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileSearchOpen, isMobileMenuOpen]);

  const handleDismissBanner = () => {
    setIsBannerDismissed(true);
    try {
      sessionStorage.setItem(BANNER_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      navigate(`/shop?search=${encodeURIComponent(trimmed)}`);
      setMobileSearchOpen(false);
    }
  };

  const showGuestBanner = !user && !isBannerDismissed;

  return (
    <header className="navbar-wrapper">
      {showGuestBanner && (
        <div className="top-banner">
          <div className="container top-banner-inner">
            <p>
              Complimentary standard shipping on every order.{' '}
              <Link to="/auth/register" className="signup-link">
                Create an account
              </Link>
            </p>
            <button
              type="button"
              className="banner-close"
              aria-label="Dismiss announcement"
              onClick={handleDismissBanner}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <nav className="main-nav" aria-label="Primary navigation">
        <div className="container main-nav-inner">
          <div className="nav-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setIsMobileMenuOpen((o) => !o)}
              aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
            </button>

            <Link to="/" className="brand-logo" onClick={() => setIsMobileMenuOpen(false)}>
              <span>SHOP.CO</span>
            </Link>

            {isMobileMenuOpen && (
              <div
                aria-hidden="true"
                className="mobile-nav-backdrop"
                onClick={() => setIsMobileMenuOpen(false)}
              />
            )}

            <ul className={`nav-links${isMobileMenuOpen ? ' mobile-active' : ''}`}>
              <li className="mobile-drawer-header hide-desktop">
                <span className="mobile-drawer-brand">SHOP.CO</span>
                <button
                  type="button"
                  className="mobile-drawer-close"
                  onClick={() => setIsMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                >
                  <X size={22} aria-hidden="true" />
                </button>
              </li>
              <li>
                <NavLink to="/shop" end onClick={() => setIsMobileMenuOpen(false)}>
                  Shop
                </NavLink>
              </li>
              <li>
                <Link to="/shop?new=true" onClick={() => setIsMobileMenuOpen(false)}>
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link to="/shop?sort=top-selling" onClick={() => setIsMobileMenuOpen(false)}>
                  Top Selling
                </Link>
              </li>
              <li>
                <Link to="/#brands" onClick={() => setIsMobileMenuOpen(false)}>
                  Brands
                </Link>
              </li>
              {isAdmin && (
                <li className="hide-desktop">
                  <Link to="/admin" onClick={() => setIsMobileMenuOpen(false)}>
                    Admin Console
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div className="nav-right">
            <button
              type="button"
              className="mobile-search-btn"
              onClick={() => setMobileSearchOpen(true)}
              aria-label="Open product search"
            >
              <Search size={20} aria-hidden="true" />
            </button>

            <search className="search-bar-container">
              <form className="search-bar" onSubmit={handleSearchSubmit}>
                <Search size={17} className="search-icon" aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Search for products"
                  placeholder="Search garments, styles..."
                  className="search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </form>
            </search>

            {mobileSearchOpen && (
              <>
                <div
                  aria-hidden="true"
                  className="mobile-search-backdrop"
                  onClick={() => setMobileSearchOpen(false)}
                />
                <dialog open className="mobile-search-overlay" aria-label="Search products">
                  <form onSubmit={handleSearchSubmit} className="mobile-search-form">
                    <Search size={18} className="search-icon" aria-hidden="true" />
                    <input
                      type="search"
                      aria-label="Search products"
                      placeholder="Search products..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      autoFocus
                    />
                    <button type="submit" className="btn btn-primary btn-sm">
                      Search
                    </button>
                  </form>
                  <button
                    type="button"
                    aria-label="Close search"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setMobileSearchOpen(false);
                      setSearchQuery('');
                    }}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </dialog>
              </>
            )}

            <div className="nav-icons">
              {isAdmin && (
                <Link to="/admin" className="nav-admin-pill hide-mobile" title="Open Admin Console">
                  <ShieldCheck size={15} aria-hidden="true" />
                  <span>Admin</span>
                </Link>
              )}

              <Link
                to="/cart"
                className="nav-icon-btn cart-icon-wrapper"
                aria-label={`Shopping bag${cartCount > 0 ? `, ${cartCount} items` : ''}`}
              >
                <ShoppingBag size={21} aria-hidden="true" />
                {cartCount > 0 && (
                  <span className="cart-badge tabular-nums">{cartCount > 99 ? '99+' : cartCount}</span>
                )}
              </Link>

              {user ? (
                <Link
                  to="/profile"
                  className="nav-avatar-btn"
                  aria-label={`Account (${user.userName})`}
                  title={user.userName}
                >
                  {userInitials || <User size={18} aria-hidden="true" />}
                </Link>
              ) : (
                <Link to="/auth/login" className="nav-icon-btn" aria-label="Sign in">
                  <User size={21} aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
