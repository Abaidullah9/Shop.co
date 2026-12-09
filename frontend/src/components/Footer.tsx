import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Footer.css';

const Footer = () => {
  const { user, isAdmin } = useAuth();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="site-footer">
      {/* Functional Editorial Collection CTA Banner (replaces dead newsletter form) */}
      <div className="container">
        <div className="footer-cta-banner">
          <div className="footer-cta-copy">
            <span className="footer-cta-eyebrow">NEW SEASON EDIT</span>
            <h2 className="footer-cta-title">ELEVATE YOUR EVERYDAY WARDROBE</h2>
          </div>
          <div className="footer-cta-actions">
            <Link to="/shop?new=true" className="btn footer-cta-primary">
              Shop New Arrivals <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
            <Link to="/shop?sort=top-selling" className="btn footer-cta-secondary">
              Explore Top Selling
            </Link>
          </div>
        </div>
      </div>

      <div className="footer-main container">
        <div className="footer-brand">
          <Link to="/" className="footer-logo">
            SHOP.CO
          </Link>
          <p className="footer-tagline">
            Thoughtfully crafted apparel designed for modern everyday wardrobes — built with enduring fabrics and clean silhouettes.
          </p>
        </div>

        <div className="footer-links">
          <div className="link-column">
            <h3>Catalog</h3>
            <Link to="/shop">All Products</Link>
            <Link to="/shop?new=true">New Arrivals</Link>
            <Link to="/shop?sort=top-selling">Top Selling</Link>
            <Link to="/shop?sort=price">Price: Low to High</Link>
          </div>
          <div className="link-column">
            <h3>Dress Styles</h3>
            <Link to="/shop?style=Casual">Casual</Link>
            <Link to="/shop?style=Formal">Formal</Link>
            <Link to="/shop?style=Party">Party</Link>
            <Link to="/shop?style=Gym">Gym</Link>
          </div>
          <div className="link-column">
            <h3>Account</h3>
            {user ? (
              <>
                <Link to="/profile">My Profile</Link>
                <Link to="/profile/orders">Order History</Link>
                <Link to="/profile/addresses">Saved Addresses</Link>
                {isAdmin && <Link to="/admin">Admin Console</Link>}
              </>
            ) : (
              <>
                <Link to="/auth/login">Sign In</Link>
                <Link to="/auth/register">Create Account</Link>
                <Link to="/cart">Shopping Bag</Link>
                <Link to="/checkout">Guest Checkout</Link>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="footer-bottom container">
        <p>© {currentYear} SHOP.CO. All rights reserved.</p>
        <p className="footer-bottom-meta">Secured payments via Stripe & Cash on Delivery</p>
      </div>
    </footer>
  );
};

export default Footer;
