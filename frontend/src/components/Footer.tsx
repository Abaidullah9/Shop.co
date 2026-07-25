import { useState } from 'react';
import { Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import './Footer.css';

const Footer = () => {
  const [email, setEmail] = useState('');
  
  return (
    <footer className="site-footer">
      {/* Newsletter Strip */}
      <div className="newsletter-strip">
        <div className="container flex items-center justify-between">
          <h2 className="newsletter-title">STAY UPTO DATE ABOUT<br/>OUR LATEST OFFERS</h2>
            <form className="newsletter-form flex flex-col gap-sm" onSubmit={(e) => { e.preventDefault(); toast.success('Subscribed to newsletter!'); setEmail(''); }}>
              <div className="input-group">
                <Mail size={20} className="mail-icon" />
                <input type="email" placeholder="Enter your email address" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <button type="submit" className="btn btn-secondary" style={{ width: '100%', backgroundColor: 'white', color: 'black' }}>Subscribe to Newsletter</button>
            </form>
        </div>
      </div>

      <div className="footer-main container">
        <div className="footer-brand">
          <h1>SHOP.CO</h1>
          <p>We have clothes that suits your style and which you're proud to wear. From women to men.</p>
          <div className="social-icons flex gap-sm">
            <a href="#"><span>TW</span></a>
            <a href="#"><span>FB</span></a>
            <a href="#"><span>IG</span></a>
            <a href="#"><span>GH</span></a>
          </div>
        </div>

        <div className="footer-links">
          <div className="link-column">
            <h3>COMPANY</h3>
            <Link to="/">About</Link>
            <Link to="/">Features</Link>
            <Link to="/">Works</Link>
            <Link to="/">Career</Link>
          </div>
          <div className="link-column">
            <h3>HELP</h3>
            <Link to="/">Customer Support</Link>
            <Link to="/">Delivery Details</Link>
            <Link to="/">Terms & Conditions</Link>
            <Link to="/">Privacy Policy</Link>
          </div>
          <div className="link-column">
            <h3>FAQ</h3>
            <Link to="/">Account</Link>
            <Link to="/">Manage Deliveries</Link>
            <Link to="/profile/orders">Orders</Link>
            <Link to="/">Payments</Link>
          </div>
          <div className="link-column">
            <h3>RESOURCES</h3>
            <Link to="/">Free eBooks</Link>
            <Link to="/">Development Tutorial</Link>
            <Link to="/">How to - Blog</Link>
            <Link to="/">Youtube Playlist</Link>
          </div>
        </div>
      </div>
      
      <div className="footer-bottom container flex items-center justify-between">
        <p>Shop.co © 2000-2023, All Rights Reserved</p>
        <div className="payment-badges flex gap-sm">
          {/* Placeholders for payment icons */}
          <div className="badge-placeholder">VISA</div>
          <div className="badge-placeholder">Mastercard</div>
          <div className="badge-placeholder">PayPal</div>
          <div className="badge-placeholder">Apple Pay</div>
          <div className="badge-placeholder">G Pay</div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
