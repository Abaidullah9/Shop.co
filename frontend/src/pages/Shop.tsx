import { useState, useEffect, useRef, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import api from '../services/api';
import './Shop.css';

const SkeletonCard = () => (
  <div className="product-card">
    <div className="product-image-wrapper">
      <div className="skeleton" style={{ width: '100%', height: '100%', borderRadius: '20px' }} />
    </div>
    <div className="product-info">
      <div className="skeleton" style={{ height: '20px', width: '70%', marginBottom: '8px' }} />
      <div className="skeleton" style={{ height: '16px', width: '40%', marginBottom: '8px' }} />
      <div className="skeleton" style={{ height: '24px', width: '50%' }} />
    </div>
  </div>
);

const Shop = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [colors, setColors] = useState<any[]>([]);
  const [sizes, setSizes] = useState<any[]>([]);

  // Extract filters from URL
  const category = searchParams.get('category') || '';
  const minPrice = searchParams.get('price[gte]') || '';
  const maxPrice = searchParams.get('price[lte]') || '';
  const colorId = searchParams.get('colorId') || '';
  const sizeId = searchParams.get('sizeId') || '';
  const sort = searchParams.get('sort') || '';
  const search = searchParams.get('search') || '';
  const page = searchParams.get('page') || '1';

  const [error, setError] = useState('');
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchFilters = async () => {
      try {
        const [catRes, colRes, sizeRes] = await Promise.all([
          api.get('/categories'),
          api.get('/colors'),
          api.get('/sizes')
        ]);
        setCategories(catRes.data.data);
        setColors(colRes.data.data);
        setSizes(sizeRes.data.data);
      } catch (err) {
        console.error("Failed to fetch filters", err);
      }
    };
    fetchFilters();
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      setError('');
      try {
        const queryStr = new URLSearchParams(searchParams);
        if (!queryStr.has('limit')) queryStr.set('limit', '12');
        if (!queryStr.has('page')) queryStr.set('page', '1');
        
        // Remove category from query, use style since Home uses it.
        // Wait, Home sets style=Casual. But the Shop page sidebar filters by categoryId.
        // So let's keep the categoryId mapping if category is passed from anywhere.
        if (queryStr.has('category')) {
          queryStr.set('categoryId', queryStr.get('category')!);
          queryStr.delete('category');
        }
        
        if (queryStr.get('new') === 'true') {
          queryStr.set('sort', '-createdAt');
          queryStr.delete('new');
        }
        if (queryStr.get('sale') === 'true') {
          queryStr.set('sort', '-totalSold');
          queryStr.delete('sale');
        }

        const prodRes = await api.get(`/products?${queryStr.toString()}`);
        setProducts(prodRes.data.data.products || []);
        setTotalPages(prodRes.data.data.totalPages || 1);
        setTotalItems(prodRes.data.data.totalItems || 0);
      } catch (err: any) { 
        console.error(err);
        setError(err.response?.data?.message || 'Failed to load products');
      } finally { 
        setLoading(false); 
      }
    };
    fetchProducts();
  }, [searchParams]);

  // Scroll to grid when page changes
  useEffect(() => {
    if (!loading && gridRef.current) {
      gridRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [page, loading]);

  const updateFilter = useCallback((key: string, value: string) => {
    setSearchParams(prev => {
      const newParams = new URLSearchParams(prev);
      if (value) newParams.set(key, value);
      else newParams.delete(key);
      if (key !== 'page') newParams.delete('page');
      return newParams;
    });
  }, [setSearchParams]);

  // Build pagination range with ellipsis
  const getPageRange = () => {
    const pages: (number | string)[] = [];
    const current = Number(page);
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (current > 3) pages.push('...');
      const start = Math.max(2, current - 1);
      const end = Math.min(totalPages - 1, current + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (current < totalPages - 2) pages.push('...');
      pages.push(totalPages);
    }
    return pages;
  };

  return (
    <div className="container shop-page">
      <Helmet>
        <title>Shop | E-Commerce Platform</title>
        <meta name="description" content="Browse our casual collection of clothing and accessories." />
      </Helmet>
      
      <div className="shop-layout">
        {/* Mobile filter overlay */}
        {mobileSidebarOpen && (
          <div
            style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)',
              zIndex: 1000, animation: 'fadeIn 0.2s ease-out'
            }}
            onClick={() => setMobileSidebarOpen(false)}
          />
        )}

        {/* Sidebar Filters */}
        <aside className={`shop-sidebar${mobileSidebarOpen ? ' sidebar-open' : ''}`}>
          <div className="sidebar-header">
            <h3 className="sidebar-title">Filters</h3>
            <span className="clear-filters-btn" onClick={() => setSearchParams({})}>Clear All</span>
          </div>

          <div className="filter-section">
            <h4 className="filter-section-header">Categories</h4>
            <div className="filter-list">
              <div className={`filter-item${!category ? ' active' : ''}`} onClick={() => { updateFilter('category', ''); setMobileSidebarOpen(false); }}>
                <span>All Categories</span>
              </div>
              {categories.map((cat: any) => (
                <div key={cat._id} className={`filter-item${category === cat._id ? ' active' : ''}`} onClick={() => { updateFilter('category', cat._id); setMobileSidebarOpen(false); }}>
                  <span>{cat.categoryName}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="filter-section">
            <h4 className="filter-section-header">Price Range</h4>
            <div className="price-range-inputs">
              <div className="price-input-wrapper">
                <span className="price-currency">$</span>
                <input type="number" placeholder="Min" value={minPrice} onChange={(e) => updateFilter('price[gte]', e.target.value)} />
              </div>
              <span className="price-separator">—</span>
              <div className="price-input-wrapper">
                <span className="price-currency">$</span>
                <input type="number" placeholder="Max" value={maxPrice} onChange={(e) => updateFilter('price[lte]', e.target.value)} />
              </div>
            </div>
          </div>

          <div className="filter-section">
            <h4 className="filter-section-header">Colors</h4>
            <div className="color-swatches">
              <button className={`color-swatch${!colorId ? ' selected' : ''}`} onClick={() => updateFilter('colorId', '')} title="All Colors">
                <span style={{ fontSize: '8px', fontWeight: 700, color: '#999' }}>ALL</span>
              </button>
              {colors.map((c: any) => (
                <button
                  key={c._id}
                  className={`color-swatch${colorId === c._id ? ' selected' : ''}`}
                  style={{ backgroundColor: c.hexCode || c.colorName }}
                  onClick={() => updateFilter('colorId', c._id)}
                  title={c.colorName}
                />
              ))}
            </div>
          </div>

          <div className="filter-section">
            <h4 className="filter-section-header">Sizes</h4>
            <div className="size-chips">
              <button className={`size-chip${!sizeId ? ' active' : ''}`} onClick={() => updateFilter('sizeId', '')}>All</button>
              {sizes.map((s: any) => (
                <button
                  key={s._id}
                  className={`size-chip${sizeId === s._id ? ' active' : ''}`}
                  onClick={() => updateFilter('sizeId', s._id)}
                >
                  {s.sizeName}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <main className="shop-main">
          <div className="shop-header">
            <div className="shop-header-left">
              <h1 className="shop-title">{search ? `"${search}"` : 'Shop Collection'}</h1>
              <p className="shop-count">{loading ? 'Loading...' : `${totalItems} Product${totalItems !== 1 ? 's' : ''}`}</p>
            </div>
            <div className="shop-header-right">
              <button className="btn btn-outline filter-toggle-btn" onClick={() => setMobileSidebarOpen(o => !o)}>
                Filters
              </button>
              <div className="sort-wrapper">
                <span>Sort by:</span>
                <select
                  className="sort-select"
                  value={sort}
                  onChange={(e) => updateFilter('sort', e.target.value)}
                >
                  <option value="-createdAt">Newest</option>
                  <option value="price">Price: Low to High</option>
                  <option value="-price">Price: High to Low</option>
                </select>
              </div>
            </div>
          </div>

          {error ? (
            <div className="shop-empty">
              <h3>Error Loading Products</h3>
              <p>{error}</p>
              <button onClick={() => window.location.reload()} className="btn btn-primary">Retry</button>
            </div>
          ) : loading ? (
            <div className="shop-grid" ref={gridRef}>
              {[1,2,3,4,5,6].map(i => <SkeletonCard key={i} />)}
            </div>
          ) : products.length === 0 ? (
            <div className="shop-empty">
              <p>No products found — try adjusting your filters.</p>
              <button className="btn btn-outline" onClick={() => setSearchParams({})}>Clear Filters</button>
            </div>
          ) : (
            <>
              <div className="shop-grid animate-fade-in" ref={gridRef}>
                {products.map(p => <ProductCard key={p._id} {...p} />)}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="pagination">
                  <button
                    className="btn btn-outline pagination-btn"
                    disabled={Number(page) <= 1}
                    onClick={() => updateFilter('page', String(Number(page) - 1))}
                  >
                    ← Previous
                  </button>
                  <div className="pagination-pages">
                    {getPageRange().map((p, i) => 
                      typeof p === 'number' ? (
                        <button
                          key={i}
                          className={`pagination-page${Number(page) === p ? ' active' : ''}`}
                          onClick={() => updateFilter('page', String(p))}
                        >
                          {p}
                        </button>
                      ) : (
                        <span key={i} className="pagination-page" style={{ cursor: 'default', opacity: 0.4 }}>…</span>
                      )
                    )}
                  </div>
                  <button
                    className="btn btn-outline pagination-btn"
                    disabled={Number(page) >= totalPages}
                    onClick={() => updateFilter('page', String(Number(page) + 1))}
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default Shop;
