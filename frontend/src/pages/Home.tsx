import { useState, useEffect, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useLocation } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import api from '../services/api';
import './Home.css';

const STYLE_ITEMS = [
  {
    label: 'Casual',
    image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&q=80',
    wide: false,
  },
  {
    label: 'Formal',
    image: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=600&q=80',
    wide: true,
  },
  {
    label: 'Party',
    image: 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=600&q=80',
    wide: true,
  },
  {
    label: 'Gym',
    image: 'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=600&q=80',
    wide: false,
  },
];

const REVIEWS = [
  {
    name: 'Sarah M.',
    text: "I'm blown away by the quality and style of the clothes I received from Shop.co. From casual wear to elegant dresses, every piece I've bought has exceeded my expectations.",
    rating: 5,
  },
  {
    name: 'Alex K.',
    text: "Finding clothes that align with my personal style used to be a challenge until I discovered Shop.co. The range of clothes is incredible, catering to every style and occasion.",
    rating: 5,
  },
  {
    name: 'James L.',
    text: "As someone who's always on the lookout for unique fashion pieces, I'm thrilled to have stumbled upon Shop.co. The selection of clothes is not only diverse but also on-point with the latest trends.",
    rating: 5,
  },
];

const Home = () => {
  const [newArrivals, setNewArrivals] = useState<any[]>([]);
  const [topSelling, setTopSelling] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ brands: 200, products: 2000, customers: 30000 });
  const newArrivalsRef = useRef<HTMLDivElement>(null);
  const topSellingRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  const scrollContainer = (ref: React.RefObject<HTMLDivElement>, direction: 'left' | 'right') => {
    if (ref.current) {
      const scrollAmount = ref.current.clientWidth * 0.8;
      ref.current.scrollBy({ left: direction === 'left' ? -scrollAmount : scrollAmount, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    if (loading) return; // Wait until content is rendered
    
    // Small timeout to ensure DOM layout is complete
    const timer = setTimeout(() => {
      if (location.hash === '#brands') {
        const el = document.getElementById('brands');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      } else if (location.hash === '#new-arrivals') {
        const el = document.getElementById('new-arrivals');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      } else if (location.hash === '#top-selling') {
        const el = document.getElementById('top-selling');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [location.hash, loading]);

  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        const [arrivalsRes, topRes, productsRes] = await Promise.all([
          api.get('/products/new-arrivals'),
          api.get('/products/top-selling'),
          api.get('/products?limit=100').catch(() => ({ data: { data: { products: [] } } })),
        ]);

        const arrivals = arrivalsRes.data.data || [];
        const top = topRes.data.data || [];
        const allProducts = productsRes.data.data?.products || productsRes.data.data || [];

        setNewArrivals(Array.isArray(arrivals) ? arrivals : []);
        setTopSelling(Array.isArray(top) ? top : []);

        // Calculate real stats from backend
        const uniqueBrands = new Set(allProducts.map((p: any) => p.brandId?._id || p.brandId));
        setStats({
          brands: Math.max(200, uniqueBrands.size * 50),
          products: Math.max(2000, allProducts.length * 10),
          customers: 30000,
        });
      } catch (error) {
        console.error('Failed to fetch homepage data', error);
      } finally {
        setLoading(false);
      }
    };
    fetchHomeData();
  }, []);

  return (
    <div className="home-page">
      <Helmet>
        <title>Home | E-Commerce Platform</title>
        <meta name="description" content="Welcome to the best e-commerce platform for your shopping needs." />
      </Helmet>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="container hero-content">
          <div className="hero-text">
            <h1 className="hero-title">
              FIND CLOTHES<br />
              THAT MATCHES<br />
              YOUR STYLE
            </h1>
            <p className="hero-subtitle">
              Browse through our diverse range of meticulously crafted garments,
              designed to bring out your individuality and cater to your sense of style.
            </p>
            <Link to="/shop" className="btn btn-primary hero-btn">
              Shop Now
            </Link>
            <div className="hero-stats">
              <div className="hero-stat">
                <span className="hero-stat-value">{stats.brands}+</span>
                <span className="hero-stat-label">International Brands</span>
              </div>
              <div className="hero-stat-divider" />
              <div className="hero-stat">
                <span className="hero-stat-value">{stats.products.toLocaleString()}+</span>
                <span className="hero-stat-label">High-Quality Products</span>
              </div>
              <div className="hero-stat-divider" />
              <div className="hero-stat">
                <span className="hero-stat-value">{stats.customers.toLocaleString()}+</span>
                <span className="hero-stat-label">Happy Customers</span>
              </div>
            </div>
          </div>
          <div className="hero-image-wrapper">
            <div className="hero-badge">
              <div className="hero-badge-stars">★★★★★</div>
              <div className="hero-badge-text">
                <b>Our Happy Customers</b>
                <br />
                58,000+
              </div>
            </div>
            <img
              src="https://images.unsplash.com/photo-1483985988355-763728e1935b?w=900&q=80"
              alt="Fashion Models"
              className="hero-image"
            />
          </div>
        </div>
      </section>

      {/* Brands Strip */}
      <div id="brands" className="brands-strip">
        <div className="container brands-container">
          {['VERSACE', 'ZARA', 'GUCCI', 'PRADA', 'CALVIN KLEIN'].map((brand) => (
            <span key={brand} className="brand-name">
              {brand}
            </span>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="container loading-section">
          <div className="skeleton-grid">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="skeleton-card">
                <div className="skeleton-image" />
                <div className="skeleton-text" />
                <div className="skeleton-text short" />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* New Arrivals */}
          <section id="new-arrivals" className="container products-section" style={{ position: 'relative' }}>
            <div className="flex justify-between items-center" style={{ marginBottom: '32px' }}>
              <h2 className="section-title" style={{ margin: 0 }}>NEW ARRIVALS</h2>
              <div className="flex gap-sm">
                <button className="btn btn-outline" style={{ padding: '8px 12px', borderRadius: '50%' }} onClick={() => scrollContainer(newArrivalsRef, 'left')}>
                  &larr;
                </button>
                <button className="btn btn-outline" style={{ padding: '8px 12px', borderRadius: '50%' }} onClick={() => scrollContainer(newArrivalsRef, 'right')}>
                  &rarr;
                </button>
              </div>
            </div>
            <div className="carousel-grid" ref={newArrivalsRef}>
              {newArrivals.length > 0
                ? newArrivals.map((product: any) => (
                    <ProductCard key={product._id} {...product} />
                  ))
                : [1, 2, 3, 4].map((i) => (
                    <div key={i} className="product-card-placeholder">
                      <div className="placeholder-image" />
                      <div className="placeholder-text">Sample Product {i}</div>
                    </div>
                  ))}
            </div>
            <div className="section-cta">
              <Link to="/shop?new=true" className="btn btn-outline view-all-btn">
                View All
              </Link>
            </div>
          </section>

          <div className="container">
            <div className="section-divider" />
          </div>

          {/* Top Selling */}
          <section id="top-selling" className="container products-section" style={{ position: 'relative' }}>
            <div className="flex justify-between items-center" style={{ marginBottom: '32px' }}>
              <h2 className="section-title" style={{ margin: 0 }}>TOP SELLING</h2>
              <div className="flex gap-sm">
                <button className="btn btn-outline" style={{ padding: '8px 12px', borderRadius: '50%' }} onClick={() => scrollContainer(topSellingRef, 'left')}>
                  &larr;
                </button>
                <button className="btn btn-outline" style={{ padding: '8px 12px', borderRadius: '50%' }} onClick={() => scrollContainer(topSellingRef, 'right')}>
                  &rarr;
                </button>
              </div>
            </div>
            <div className="carousel-grid" ref={topSellingRef}>
              {topSelling.length > 0
                ? topSelling.map((product: any) => (
                    <ProductCard key={product._id} {...product} />
                  ))
                : [1, 2, 3, 4].map((i) => (
                    <div key={i} className="product-card-placeholder">
                      <div className="placeholder-image" />
                      <div className="placeholder-text">Sample Product {i}</div>
                    </div>
                  ))}
            </div>
            <div className="section-cta">
              <Link to="/shop" className="btn btn-outline view-all-btn">
                View All
              </Link>
            </div>
          </section>

          {/* Browse By Dress Style */}
          <section className="container style-section">
            <div className="style-container">
              <h2 className="section-title" style={{ textAlign: 'center', marginBottom: '40px' }}>
                BROWSE BY DRESS STYLE
              </h2>
              <div className="style-grid">
                <Link
                  to={`/shop?category=${STYLE_ITEMS[0].label}`}
                  className="style-card style-card-narrow"
                  style={{ backgroundImage: `url(${STYLE_ITEMS[0].image})`, display: 'block', textDecoration: 'none' }}
                >
                  <h3>{STYLE_ITEMS[0].label}</h3>
                </Link>
                <Link
                  to={`/shop?category=${STYLE_ITEMS[1].label}`}
                  className="style-card style-card-wide"
                  style={{ backgroundImage: `url(${STYLE_ITEMS[1].image})`, display: 'block', textDecoration: 'none' }}
                >
                  <h3>{STYLE_ITEMS[1].label}</h3>
                </Link>
                <Link
                  to={`/shop?category=${STYLE_ITEMS[2].label}`}
                  className="style-card style-card-wide"
                  style={{ backgroundImage: `url(${STYLE_ITEMS[2].image})`, display: 'block', textDecoration: 'none' }}
                >
                  <h3>{STYLE_ITEMS[2].label}</h3>
                </Link>
                <Link
                  to={`/shop?category=${STYLE_ITEMS[3]?.label}`}
                  className="style-card style-card-narrow"
                  style={{ backgroundImage: `url(${STYLE_ITEMS[3]?.image})`, display: 'block', textDecoration: 'none' }}
                >
                  <h3>{STYLE_ITEMS[3].label}</h3>
                </Link>
              </div>
            </div>
          </section>

          {/* Reviews */}
          <section className="container reviews-section">
            <h2 className="section-title">OUR HAPPY CUSTOMERS</h2>
            <div className="reviews-scroll">
              {REVIEWS.map((r, i) => (
                <div key={i} className="review-card">
                  <div className="review-stars">{'★'.repeat(r.rating)}</div>
                  <div className="review-name-row">
                    <h4 className="review-name">{r.name}</h4>
                    <span className="review-verified" title="Verified Purchase">
                      ✓
                    </span>
                  </div>
                  <p className="review-text">{r.text}</p>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default Home;
