import { useState, useEffect, useRef, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import type { Brand, Category, Color, Product, Size } from '@shared/types';
import ProductCard from '../components/ProductCard';
import api from '../services/api';
import './Shop.css';

const DRESS_STYLES = ['Casual', 'Formal', 'Party', 'Gym'] as const;

const SkeletonCard = () => (
  <div className="product-card" aria-hidden="true">
    <div className="product-image-wrapper">
      <div className="skeleton shop-skeleton-img" />
    </div>
    <div className="product-info">
      <div className="skeleton shop-skeleton-line lg" />
      <div className="skeleton shop-skeleton-line sm" />
      <div className="skeleton shop-skeleton-line md" />
    </div>
  </div>
);

const Shop = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [colors, setColors] = useState<Color[]>([]);
  const [sizes, setSizes] = useState<Size[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  const category = searchParams.get('category') || '';
  const brandId = searchParams.get('brandId') || '';
  const style = searchParams.get('style') || '';
  const isNewOnly = searchParams.get('new') === 'true';
  const urlMinPrice = searchParams.get('price[gte]') || '';
  const urlMaxPrice = searchParams.get('price[lte]') || '';
  const colorId = searchParams.get('colorId') || '';
  const sizeId = searchParams.get('sizeId') || '';
  const sort = searchParams.get('sort') || '-createdAt';
  const search = searchParams.get('search') || '';
  const page = searchParams.get('page') || '1';

  const [minPriceInput, setMinPriceInput] = useState(urlMinPrice);
  const [maxPriceInput, setMaxPriceInput] = useState(urlMaxPrice);
  const [error, setError] = useState('');
  const gridRef = useRef<HTMLDivElement | null>(null);
  const prevPageRef = useRef(page);

  useEffect(() => {
    setMinPriceInput(urlMinPrice);
    setMaxPriceInput(urlMaxPrice);
  }, [urlMinPrice, urlMaxPrice]);

  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileSidebarOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [mobileSidebarOpen]);

  const updateFilter = useCallback(
    (key: string, value: string) => {
      setSearchParams((prev) => {
        const newParams = new URLSearchParams(prev);
        if (value) newParams.set(key, value);
        else newParams.delete(key);
        if (key !== 'page') newParams.delete('page');
        return newParams;
      });
    },
    [setSearchParams]
  );

  useEffect(() => {
    if (minPriceInput === urlMinPrice && maxPriceInput === urlMaxPrice) return;
    const timer = setTimeout(() => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (minPriceInput) next.set('price[gte]', minPriceInput);
        else next.delete('price[gte]');
        if (maxPriceInput) next.set('price[lte]', maxPriceInput);
        else next.delete('price[lte]');
        next.delete('page');
        return next;
      });
    }, 450);
    return () => clearTimeout(timer);
  }, [minPriceInput, maxPriceInput, urlMinPrice, urlMaxPrice, setSearchParams]);

  useEffect(() => {
    const controller = new AbortController();
    const fetchFilters = async () => {
      try {
        const [catRes, brandRes, colRes, sizeRes] = await Promise.all([
          api.get('/categories', { signal: controller.signal }),
          api.get('/brands', { signal: controller.signal }),
          api.get('/colors', { signal: controller.signal }),
          api.get('/sizes', { signal: controller.signal }),
        ]);
        setCategories(catRes.data.data || []);
        setBrands(brandRes.data.data || []);
        setColors(colRes.data.data || []);
        setSizes(sizeRes.data.data || []);
      } catch {
        // Optional sidebar filter metadata
      }
    };
    void fetchFilters();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const fetchProducts = async () => {
      setLoading(true);
      setError('');
      try {
        const queryStr = new URLSearchParams(searchParams);
        if (!queryStr.has('limit')) queryStr.set('limit', '12');
        if (!queryStr.has('page')) queryStr.set('page', '1');

        if (queryStr.has('category')) {
          queryStr.set('categoryId', queryStr.get('category')!);
          queryStr.delete('category');
        }
        if (queryStr.get('new') === 'true') {
          queryStr.set('isNewArrival', 'true');
          if (!queryStr.has('sort')) queryStr.set('sort', '-createdAt');
          queryStr.delete('new');
        }

        const prodRes = await api.get(`/products?${queryStr.toString()}`, {
          signal: controller.signal,
        });
        setProducts(prodRes.data.data.products || []);
        setTotalPages(prodRes.data.data.totalPages || 1);
        setTotalItems(prodRes.data.data.totalItems || 0);
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'CanceledError') return;
        const axiosErr = err as { response?: { data?: { message?: string } } };
        setError(axiosErr.response?.data?.message || 'Failed to load products');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };
    void fetchProducts();
    return () => controller.abort();
  }, [searchParams, retryKey]);

  // Scroll only when the user actually navigates between pages
  useEffect(() => {
    if (prevPageRef.current !== page) {
      prevPageRef.current = page;
      gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [page]);

  const activeFilterCount = [
    category,
    brandId,
    style,
    colorId,
    sizeId,
    urlMinPrice,
    urlMaxPrice,
    isNewOnly ? '1' : '',
    search,
  ].filter(Boolean).length;

  const selectedBrand = brands.find((b) => b._id === brandId);
  const selectedCategory = categories.find((c) => c._id === category);

  const pageHeading = search
    ? `Results for "${search}"`
    : selectedBrand
      ? selectedBrand.brandName
      : selectedCategory
        ? selectedCategory.categoryName
        : style
          ? `${style} Edit`
          : isNewOnly
            ? 'New Arrivals'
            : sort === 'top-selling'
              ? 'Top Selling'
              : 'All Garments';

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
        <title>{`${pageHeading} | SHOP.CO`}</title>
        <meta name="description" content="Browse our curated collection of clothing and accessories." />
      </Helmet>

      <div className="shop-layout">
        {mobileSidebarOpen && (
          <div
            aria-hidden="true"
            className="shop-sidebar-backdrop"
            onClick={() => setMobileSidebarOpen(false)}
          />
        )}

        {/* Sidebar Filters */}
        <aside className={`shop-sidebar${mobileSidebarOpen ? ' sidebar-open' : ''}`} aria-label="Product filters">
          <div className="sidebar-header">
            <h2 className="sidebar-title">
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </h2>
            <div className="sidebar-header-actions">
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  className="clear-filters-btn"
                  onClick={() => setSearchParams({})}
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                className="sidebar-close-btn hide-desktop"
                aria-label="Close filters"
                onClick={() => setMobileSidebarOpen(false)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="filter-section">
            <h3 className="filter-section-header">Categories</h3>
            <div className="filter-list">
              <button
                type="button"
                className={`filter-item${!category ? ' active' : ''}`}
                onClick={() => {
                  updateFilter('category', '');
                  setMobileSidebarOpen(false);
                }}
              >
                <span>All Categories</span>
              </button>
              {categories.map((cat) => (
                <button
                  key={cat._id}
                  type="button"
                  className={`filter-item${category === cat._id ? ' active' : ''}`}
                  onClick={() => {
                    updateFilter('category', cat._id);
                    setMobileSidebarOpen(false);
                  }}
                >
                  <span>{cat.categoryName}</span>
                </button>
              ))}
            </div>
          </div>

          {brands.length > 0 && (
            <div className="filter-section">
              <h3 className="filter-section-header">Brands</h3>
              <div className="filter-list">
                <button
                  type="button"
                  className={`filter-item${!brandId ? ' active' : ''}`}
                  onClick={() => {
                    updateFilter('brandId', '');
                    setMobileSidebarOpen(false);
                  }}
                >
                  <span>All Brands</span>
                </button>
                {brands.map((brand) => (
                  <button
                    key={brand._id}
                    type="button"
                    className={`filter-item${brandId === brand._id ? ' active' : ''}`}
                    onClick={() => {
                      updateFilter('brandId', brand._id);
                      setMobileSidebarOpen(false);
                    }}
                  >
                    <span>{brand.brandName}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="filter-section">
            <h3 className="filter-section-header">Dress Style</h3>
            <div className="size-chips">
              <button
                type="button"
                className={`size-chip${!style ? ' active' : ''}`}
                onClick={() => updateFilter('style', '')}
              >
                All
              </button>
              {DRESS_STYLES.map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`size-chip${style === st ? ' active' : ''}`}
                  aria-pressed={style === st}
                  onClick={() => updateFilter('style', st)}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-section">
            <h3 className="filter-section-header">Price Range</h3>
            <div className="price-range-inputs">
              <div className="price-input-wrapper">
                <span className="price-currency" aria-hidden="true">$</span>
                <input
                  type="number"
                  min={0}
                  aria-label="Minimum price"
                  placeholder="Min"
                  value={minPriceInput}
                  onChange={(e) => setMinPriceInput(e.target.value)}
                />
              </div>
              <span className="price-separator" aria-hidden="true">–</span>
              <div className="price-input-wrapper">
                <span className="price-currency" aria-hidden="true">$</span>
                <input
                  type="number"
                  min={0}
                  aria-label="Maximum price"
                  placeholder="Max"
                  value={maxPriceInput}
                  onChange={(e) => setMaxPriceInput(e.target.value)}
                />
              </div>
            </div>
          </div>

          {colors.length > 0 && (
            <div className="filter-section">
              <h3 className="filter-section-header">Colors</h3>
              <div className="color-swatches">
                <button
                  type="button"
                  aria-label="All colors"
                  className={`color-swatch color-swatch-all${!colorId ? ' selected' : ''}`}
                  onClick={() => updateFilter('colorId', '')}
                  title="All Colors"
                >
                  ALL
                </button>
                {colors.map((c) => {
                  const label = c.productColorName || c.colorName || 'Color';
                  return (
                    <button
                      key={c._id}
                      type="button"
                      aria-label={`Filter by color ${label}`}
                      aria-pressed={colorId === c._id}
                      className={`color-swatch${colorId === c._id ? ' selected' : ''}`}
                      style={{ backgroundColor: c.hexCode || c.colorName }}
                      onClick={() => updateFilter('colorId', c._id)}
                      title={label}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {sizes.length > 0 && (
            <div className="filter-section">
              <h3 className="filter-section-header">Sizes</h3>
              <div className="size-chips">
                <button
                  type="button"
                  className={`size-chip${!sizeId ? ' active' : ''}`}
                  onClick={() => updateFilter('sizeId', '')}
                >
                  All
                </button>
                {sizes.map((s) => (
                  <button
                    key={s._id}
                    type="button"
                    className={`size-chip${sizeId === s._id ? ' active' : ''}`}
                    aria-pressed={sizeId === s._id}
                    onClick={() => updateFilter('sizeId', s._id)}
                  >
                    {s.sizeName}
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* Product Grid */}
        <section className="shop-main" aria-label="Product catalog">
          <div className="shop-header">
            <div className="shop-header-left">
              <h1 className="shop-title">{pageHeading}</h1>
              <p className="shop-count tabular-nums">
                {loading ? 'Updating catalog...' : `${totalItems} item${totalItems !== 1 ? 's' : ''}`}
              </p>
            </div>
            <div className="shop-header-right">
              <button
                type="button"
                aria-expanded={mobileSidebarOpen}
                className="btn btn-outline btn-sm filter-toggle-btn"
                onClick={() => setMobileSidebarOpen((o) => !o)}
              >
                <SlidersHorizontal size={15} aria-hidden="true" />
                Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
              </button>
              <div className="sort-wrapper">
                <label htmlFor="shop-sort">Sort:</label>
                <select
                  id="shop-sort"
                  className="input sort-select"
                  value={sort}
                  onChange={(e) => updateFilter('sort', e.target.value)}
                >
                  <option value="-createdAt">Newest</option>
                  <option value="top-selling">Top Selling</option>
                  <option value="price">Price: Low to High</option>
                  <option value="-price">Price: High to Low</option>
                </select>
              </div>
            </div>
          </div>

          {error ? (
            <div className="shop-empty" role="alert">
              <h3>Unable to load products</h3>
              <p>{error}</p>
              <button
                type="button"
                onClick={() => setRetryKey((k) => k + 1)}
                className="btn btn-primary"
              >
                Try Again
              </button>
            </div>
          ) : loading ? (
            <div className="shop-grid" ref={gridRef} aria-busy="true">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="shop-empty">
              <h3>No matching garments</h3>
              <p>Try widening your price range or clearing active filters.</p>
              <button type="button" className="btn btn-primary" onClick={() => setSearchParams({})}>
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="shop-grid animate-fade-in" ref={gridRef}>
                {products.map((p) => (
                  <ProductCard key={p._id} {...p} />
                ))}
              </div>

              {totalPages > 1 && (
                <nav className="pagination" aria-label="Product pages">
                  <button
                    type="button"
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
                          key={p}
                          type="button"
                          aria-current={Number(page) === p ? 'page' : undefined}
                          className={`pagination-page tabular-nums${Number(page) === p ? ' active' : ''}`}
                          onClick={() => updateFilter('page', String(p))}
                        >
                          {p}
                        </button>
                      ) : (
                        <span key={`ellipsis-${i}`} className="pagination-ellipsis" aria-hidden="true">
                          …
                        </span>
                      )
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline pagination-btn"
                    disabled={Number(page) >= totalPages}
                    onClick={() => updateFilter('page', String(Number(page) + 1))}
                  >
                    Next →
                  </button>
                </nav>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
};

export default Shop;
