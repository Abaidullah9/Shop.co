import { useState, useEffect, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import type { Brand, Product, Review } from '@shared/types';
import ProductCard from '../components/ProductCard';
import StarRating from '../components/StarRating';
import api from '../services/api';
import './Home.css';

const STYLE_ITEMS = [
  {
    label: 'Casual',
    subtitle: 'Effortless daily essentials',
    image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&q=80',
    wide: false,
  },
  {
    label: 'Formal',
    subtitle: 'Sharp tailoring & crisp structure',
    image: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=800&q=80',
    wide: true,
  },
  {
    label: 'Party',
    subtitle: 'Statement evening silhouettes',
    image: 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=800&q=80',
    wide: true,
  },
  {
    label: 'Gym',
    subtitle: 'Performance activewear',
    image: 'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=800&q=80',
    wide: false,
  },
] as const;

interface PublicStats {
  brands: number;
  products: number;
  customers: number;
}

const Home = () => {
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [topSelling, setTopSelling] = useState<Product[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const newArrivalsRef = useRef<HTMLDivElement | null>(null);
  const topSellingRef = useRef<HTMLDivElement | null>(null);
  const location = useLocation();

  const scrollContainer = (ref: React.RefObject<HTMLDivElement | null>, direction: 'left' | 'right') => {
    if (ref.current) {
      const scrollAmount = ref.current.clientWidth * 0.78;
      ref.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  useEffect(() => {
    if (loading || !location.hash) return;
    const targetId = location.hash.replace(/^#/, '');
    if (targetId === 'brands' || targetId === 'new-arrivals' || targetId === 'top-selling') {
      const timer = setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [location.hash, loading]);

  useEffect(() => {
    const controller = new AbortController();
    const fetchHomeData = async () => {
      try {
        setError('');
        const [arrivalsRes, topRes, statsRes, brandsRes, reviewsRes] = await Promise.all([
          api.get('/products/new-arrivals', { signal: controller.signal }),
          api.get('/products/top-selling', { signal: controller.signal }),
          api.get('/analytics/public-stats', { signal: controller.signal }).catch(() => null),
          api.get('/brands', { signal: controller.signal }).catch(() => null),
          api.get('/reviews', { signal: controller.signal }).catch(() => null),
        ]);

        setNewArrivals(Array.isArray(arrivalsRes.data?.data) ? arrivalsRes.data.data : []);
        setTopSelling(Array.isArray(topRes.data?.data) ? topRes.data.data : []);

        const publicStats = statsRes?.data?.data;
        if (publicStats) {
          setStats({
            brands: Number(publicStats.totalBrands ?? 0),
            products: Number(publicStats.totalProducts ?? 0),
            customers: Number(publicStats.totalCustomers ?? 0),
          });
        }

        const loadedBrands: Brand[] = Array.isArray(brandsRes?.data?.data) ? brandsRes.data.data : [];
        setBrands(loadedBrands.filter((b) => Boolean(b?.brandName)));

        const loadedReviews: Review[] = Array.isArray(reviewsRes?.data?.data) ? reviewsRes.data.data : [];
        setReviews(loadedReviews.filter((r) => Boolean(r?.reviewDetail?.trim())).slice(0, 6));
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'CanceledError') return;
        setError('Unable to load featured products right now. Please try again shortly.');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };
    void fetchHomeData();
    return () => controller.abort();
  }, []);

  const visibleStats = stats
    ? [
        { value: stats.brands, label: 'Curated Brands' },
        { value: stats.products, label: 'Active Garments' },
        { value: stats.customers, label: 'Members' },
      ].filter((s) => s.value > 0)
    : [];

  return (
    <div className="home-page">
      <Helmet>
        <title>SHOP.CO — Find Clothes That Match Your Style</title>
        <meta name="description" content="Browse meticulously crafted garments on SHOP.CO." />
      </Helmet>

      {/* Editorial Hero Section */}
      <section className="hero-section">
        <div className="container hero-content">
          <div className="hero-text animate-slide-up">
            <span className="hero-eyebrow">CONTEMPORARY READY-TO-WEAR</span>
            <h1 className="hero-title">
              FIND CLOTHES
              <br />
              THAT MATCH
              <br />
              YOUR STYLE
            </h1>
            <p className="hero-subtitle">
              Meticulously crafted garments designed around clean proportion, durable fabrics, and effortless everyday versatility.
            </p>
            <div className="hero-actions">
              <Link to="/shop" className="btn btn-primary hero-btn">
                Shop Collection <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link to="/shop?new=true" className="btn btn-outline hero-btn-secondary">
                New Arrivals
              </Link>
            </div>

            {visibleStats.length > 0 && (
              <div className="hero-stats">
                {visibleStats.map((stat, idx) => (
                  <div key={stat.label} className="hero-stat-item">
                    {idx > 0 && <div className="hero-stat-divider" aria-hidden="true" />}
                    <div className="hero-stat">
                      <span className="hero-stat-value tabular-nums">{stat.value.toLocaleString()}</span>
                      <span className="hero-stat-label">{stat.label}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="hero-image-wrapper">
            <img
              src="https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1000&q=85"
              alt="Editorial fashion lookbook featuring contemporary ready-to-wear styling"
              className="hero-image"
            />
          </div>
        </div>
      </section>

      {/* Real Clickable Brands Strip (only shown when real brands exist) */}
      {brands.length > 0 && (
        <section id="brands" className="brands-strip" aria-label="Shop by brand">
          <div className="container brands-container">
            {brands.slice(0, 8).map((brand) => (
              <Link
                key={brand._id}
                to={`/shop?brandId=${encodeURIComponent(brand._id)}`}
                className="brand-link"
              >
                {brand.brandName}
              </Link>
            ))}
          </div>
        </section>
      )}

      {loading ? (
        <div className="container loading-section" aria-busy="true" aria-label="Loading featured products">
          <div className="skeleton-grid">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="skeleton-card">
                <div className="skeleton skeleton-image" />
                <div className="skeleton skeleton-text" />
                <div className="skeleton skeleton-text short" />
              </div>
            ))}
          </div>
        </div>
      ) : error ? (
        <div className="container home-error-state" role="alert">
          <p>{error}</p>
          <Link to="/shop" className="btn btn-primary">
            Browse Full Catalog
          </Link>
        </div>
      ) : (
        <>
          {/* New Arrivals */}
          {newArrivals.length > 0 && (
            <section id="new-arrivals" className="container products-section">
              <div className="section-header-bar">
                <div>
                  <span className="section-eyebrow">JUST LANDED</span>
                  <h2 className="section-title">NEW ARRIVALS</h2>
                </div>
                <div className="carousel-controls">
                  <button
                    type="button"
                    aria-label="Scroll new arrivals left"
                    className="carousel-arrow-btn"
                    onClick={() => scrollContainer(newArrivalsRef, 'left')}
                  >
                    <ArrowLeft size={18} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Scroll new arrivals right"
                    className="carousel-arrow-btn"
                    onClick={() => scrollContainer(newArrivalsRef, 'right')}
                  >
                    <ArrowRight size={18} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="carousel-grid" ref={newArrivalsRef}>
                {newArrivals.map((product) => (
                  <ProductCard key={product._id} {...product} />
                ))}
              </div>

              <div className="section-cta">
                <Link to="/shop?new=true" className="btn btn-outline view-all-btn">
                  View All New Arrivals <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </section>
          )}

          {newArrivals.length > 0 && topSelling.length > 0 && (
            <div className="container">
              <div className="section-divider" />
            </div>
          )}

          {/* Top Selling */}
          {topSelling.length > 0 && (
            <section id="top-selling" className="container products-section">
              <div className="section-header-bar">
                <div>
                  <span className="section-eyebrow">MOST COVETED</span>
                  <h2 className="section-title">TOP SELLING</h2>
                </div>
                <div className="carousel-controls">
                  <button
                    type="button"
                    aria-label="Scroll top selling left"
                    className="carousel-arrow-btn"
                    onClick={() => scrollContainer(topSellingRef, 'left')}
                  >
                    <ArrowLeft size={18} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Scroll top selling right"
                    className="carousel-arrow-btn"
                    onClick={() => scrollContainer(topSellingRef, 'right')}
                  >
                    <ArrowRight size={18} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="carousel-grid" ref={topSellingRef}>
                {topSelling.map((product) => (
                  <ProductCard key={product._id} {...product} />
                ))}
              </div>

              <div className="section-cta">
                <Link to="/shop?sort=top-selling" className="btn btn-outline view-all-btn">
                  View All Top Selling <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </section>
          )}

          {/* Browse By Dress Style — Editorial Bento Lookbook */}
          <section className="container style-section">
            <div className="style-container">
              <div className="style-section-header">
                <span className="section-eyebrow">CURATED EDITS</span>
                <h2 className="section-title">BROWSE BY DRESS STYLE</h2>
              </div>
              <div className="style-grid">
                {STYLE_ITEMS.map((item) => (
                  <Link
                    key={item.label}
                    to={`/shop?style=${item.label}`}
                    className={`style-card ${item.wide ? 'style-card-wide' : 'style-card-narrow'}`}
                    style={{ backgroundImage: `url(${item.image})` }}
                  >
                    <div className="style-card-content">
                      <h3>{item.label}</h3>
                      <p>{item.subtitle}</p>
                    </div>
                    <span className="style-card-arrow" aria-hidden="true">
                      <ArrowUpRight size={18} />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </section>

          {/* Real Verified Customer Reviews (only rendered if real DB reviews exist) */}
          {reviews.length > 0 && (
            <section className="container reviews-section">
              <div className="section-header-bar">
                <div>
                  <span className="section-eyebrow">VERIFIED BUYERS</span>
                  <h2 className="section-title">CUSTOMER REVIEWS</h2>
                </div>
              </div>
              <div className="reviews-scroll">
                {reviews.slice(0, 3).map((r) => {
                  const reviewerName =
                    typeof r.userId === 'object' && r.userId !== null ? r.userId.userName : 'Verified Buyer';
                  const prodObj = typeof r.productId === 'object' && r.productId !== null ? r.productId : null;
                  const prodId = prodObj?._id || (typeof r.productId === 'string' ? r.productId : '');

                  return (
                    <article key={r._id} className="review-card">
                      <div className="review-stars">
                        <StarRating rating={r.rating} size={16} />
                      </div>
                      <div className="review-name-row">
                        <h3 className="review-name">{reviewerName}</h3>
                        <CheckCircle2 size={16} className="review-verified-icon" aria-label="Verified purchase" />
                      </div>
                      <p className="review-text">"{r.reviewDetail}"</p>
                      {prodObj?.productName && prodId && (
                        <Link to={`/shop/${prodId}`} className="review-product-link">
                          {prodObj.productName} <ArrowUpRight size={13} aria-hidden="true" />
                        </Link>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};

export default Home;
