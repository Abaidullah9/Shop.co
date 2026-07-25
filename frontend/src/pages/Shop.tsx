import { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import api from '../services/api';
import './Shop.css';

const Shop = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);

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

  useEffect(() => {
    const fetchData = async () => {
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

        const [catRes, prodRes, colRes, sizeRes] = await Promise.all([
          api.get('/categories'),
          api.get(`/products?${queryStr.toString()}`),
          api.get('/colors'),
          api.get('/sizes')
        ]);
        setCategories(catRes.data.data);
        setProducts(prodRes.data.data.products || []);
        setTotalPages(prodRes.data.data.totalPages || 1);
        setColors(colRes.data.data);
        setSizes(sizeRes.data.data);
      } catch (err: any) { 
        console.error(err);
        setError(err.response?.data?.message || 'Failed to load products');
      }
      finally { setLoading(false); }
    };
    fetchData();
  }, [searchParams]);

  const updateFilter = (key: string, value: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) newParams.set(key, value);
    else newParams.delete(key);
    
    // Reset page to 1 when any other filter changes
    if (key !== 'page') newParams.delete('page');
    
    setSearchParams(newParams);
  };

  return (
    <div className="container shop-page">
      <Helmet>
        <title>Shop | E-Commerce Platform</title>
        <meta name="description" content="Browse our casual collection of clothing and accessories." />
      </Helmet>
      
      <div className="shop-layout">
        {/* Sidebar Filters */}
        <aside className="shop-sidebar">
          <h3 className="filter-title">Filters</h3>
          <div className="filter-group">
            <h4>Categories</h4>
            <ul className="filter-list">
              <li className={!category ? 'active' : ''} onClick={() => updateFilter('category', '')}>All Categories</li>
              {categories.map((cat: any) => (
                <li key={cat._id} className={category === cat._id ? 'active' : ''} onClick={() => updateFilter('category', cat._id)}>
                  {cat.categoryName}
                </li>
              ))}
            </ul>
            
            <h4 style={{marginTop: 24}}>Price Range</h4>
            <div className="flex gap-sm">
              <input type="number" placeholder="Min" className="input" value={minPrice} onChange={(e) => updateFilter('price[gte]', e.target.value)} />
              <input type="number" placeholder="Max" className="input" value={maxPrice} onChange={(e) => updateFilter('price[lte]', e.target.value)} />
            </div>

            <h4 style={{marginTop: 24}}>Colors</h4>
            <div className="filter-chips">
              <button 
                className={`filter-chip ${!colorId ? 'active' : ''}`} 
                onClick={() => updateFilter('colorId', '')}
              >
                All
              </button>
              {colors.map((c: any) => (
                <button 
                  key={c._id}
                  className={`filter-chip ${colorId === c._id ? 'active' : ''}`}
                  onClick={() => updateFilter('colorId', c._id)}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <span style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: c.hexCode || c.colorName, border: '1px solid #ddd' }}></span>
                  {c.colorName}
                </button>
              ))}
            </div>

            <h4 style={{marginTop: 24}}>Sizes</h4>
            <div className="filter-chips">
              <button 
                className={`filter-chip ${!sizeId ? 'active' : ''}`} 
                onClick={() => updateFilter('sizeId', '')}
              >
                All
              </button>
              {sizes.map((s: any) => (
                <button 
                  key={s._id}
                  className={`filter-chip ${sizeId === s._id ? 'active' : ''}`}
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
          <div className="shop-header flex justify-between items-center">
            <h1>{search ? `Search: ${search}` : 'Shop Collection'}</h1>
            <div className="flex items-center gap-md">
              <span style={{ color: 'var(--color-gray-500)' }}>Showing {products.length} Products</span>
              <select 
                className="input" 
                style={{ width: 'auto', padding: '8px' }} 
                value={sort} 
                onChange={(e) => updateFilter('sort', e.target.value)}
              >
                <option value="-createdAt">Newest Arrivals</option>
                <option value="price">Price: Low to High</option>
                <option value="-price">Price: High to Low</option>
              </select>
            </div>
          </div>

          {error ? (
            <div className="empty-state">
              <h3>Error Loading Products</h3>
              <p>{error}</p>
              <button onClick={() => window.location.reload()} className="btn btn-primary" style={{marginTop: 16}}>Retry</button>
            </div>
          ) : loading ? <div>Loading...</div> : (
            <div className="grid grid-cols-3 gap-lg">
              {products.map(p => <ProductCard key={p._id} {...p} />)}
            </div>
          )}

          {/* Pagination Controls */}
          <div className="pagination flex justify-center gap-sm" style={{marginTop: 40}}>
            {[...Array(totalPages)].map((_, i) => (
              <button 
                key={i} 
                className={`btn ${Number(page) === i + 1 ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => updateFilter('page', String(i + 1))}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Shop;
