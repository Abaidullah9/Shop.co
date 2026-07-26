import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Edit, Trash2, UploadCloud, Package, AlertTriangle } from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../services/api';


const AdminProducts = () => {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchFilter, setSearchFilter] = useState('');
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [bulkAction, setBulkAction] = useState('');
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false);
  const [statusConfirmId, setStatusConfirmId] = useState<string | null>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('');
  const navigate = useNavigate();
  const limit = 10;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (searchFilter) params.append('search', searchFilter);
      if (categoryFilter) params.append('category', categoryFilter);
      const res = await api.get(`/products?${params}`);
      const data = res.data.data.products || res.data.data || [];
      setProducts(data);
      if (res.data.data.totalPages) {
        setTotalPages(res.data.data.totalPages);
      }
    } catch (error) {
      console.error('Failed to fetch admin products', error);
    } finally {
      setLoading(false);
    }
  }, [page, searchFilter, categoryFilter]);

  useEffect(() => {
    fetchProducts();
  }, [page, searchFilter, categoryFilter, fetchProducts]);

  // Load categories for filter
  useEffect(() => {
    api.get('/categories').then(res => setCategories(res.data.data || [])).catch(() => {});
  }, []);

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      await api.delete(`/products/${id}`);
      fetchProducts();
    } catch (error) {
      console.error(error);
      toast.error('Failed to delete product');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      toast.loading('Uploading products...', { id: 'csv-upload' });
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/products/bulk', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(res.data.message || 'Upload complete', { id: 'csv-upload' });
      fetchProducts();
    } catch (error: any) {
      console.error(error);
      toast.error(error.response?.data?.message || 'Failed to upload CSV', { id: 'csv-upload' });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="admin-products" style={{ position: 'relative' }}>
      <div className="flex justify-between items-center" style={{ marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div className="flex items-center gap-md">
          <button className="btn-back hide-desktop" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Products</h1>
        </div>
        
        <div className="flex gap-sm items-center flex-wrap">
          <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--color-gray-600)', whiteSpace: 'nowrap' }}>Filter by:</span>
          <select
            className="input"
            style={{ padding: '8px', fontSize: '0.875rem', width: '140px' }}
            value={categoryFilter}
            onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
          >
            <option value="">All Categories</option>
            {categories.map(c => <option key={c._id} value={c._id}>{c.categoryName}</option>)}
          </select>
          <input 
            type="text" 
            className="input" 
            placeholder="Search products..." 
            style={{ padding: '8px 12px', fontSize: '0.875rem', width: '200px' }}
            value={searchFilter}
            onChange={(e) => {
              setSearchFilter(e.target.value);
              setPage(1);
            }}
          />
          <input type="file" accept=".csv" ref={fileInputRef} style={{ display: 'none' }} onChange={handleFileUpload} />
          <button className="btn btn-outline flex items-center gap-xs" onClick={() => fileInputRef.current?.click()}>
            <UploadCloud size={20} /> Import CSV
          </button>
          <Link to="/admin/products/add" className="btn btn-primary flex items-center gap-xs">
            <Plus size={20} /> Add Product
          </Link>
        </div>
      </div>

      {/* Bulk action bar */}
      {selectedProducts.length > 0 && (
        <div className="flex gap-sm items-center" style={{ backgroundColor: 'var(--color-white)', padding: '12px 20px', borderRadius: '12px', border: '1px solid var(--color-gray-200)', marginBottom: '16px' }}>
          <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>{selectedProducts.length} selected</span>
          <select 
            className="input" 
            style={{ padding: '8px', fontSize: '0.875rem', minWidth: '150px' }}
            value={bulkAction}
            onChange={(e) => setBulkAction(e.target.value)}
          >
            <option value="">Bulk action...</option>
            <option value="activate">Activate All</option>
            <option value="deactivate">Deactivate All</option>
            <option value="delete">Delete All</option>
          </select>
          <button 
            className="btn btn-primary" 
            style={{ padding: '8px 16px', fontSize: '0.875rem' }} 
            onClick={() => {
              if (!bulkAction) { toast.error('Select an action'); return; }
              setBulkConfirmOpen(true);
            }}
            disabled={!bulkAction}
          >
            Apply
          </button>
          <button className="btn btn-outline" style={{ padding: '8px 16px', fontSize: '0.875rem' }} onClick={() => setSelectedProducts([])}>
            Clear Selection
          </button>
        </div>
      )}

      {loading ? (
        <div>Loading products...</div>
      ) : (
        <div>
          <div className="grid gap-md" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
            {products.map((product) => (
              <div key={product._id} style={{ 
                background: '#fff', 
                borderRadius: '16px', 
                border: '1px solid #e5e7eb',
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden'
              }}>
                <div style={{ height: '160px', background: 'var(--color-gray-100)', position: 'relative' }}>
                  <div style={{ position: 'absolute', top: '8px', left: '8px', zIndex: 2 }}>
                    <input 
                      type="checkbox" 
                      checked={selectedProducts.includes(product._id)}
                      onChange={(e) => {
                        if (e.target.checked) setSelectedProducts(prev => [...prev, product._id]);
                        else setSelectedProducts(prev => prev.filter(id => id !== product._id));
                      }}
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                    />
                  </div>
                  {product.productImages?.[0]?.url ? (
                    <img
                      src={product.productImages[0].url}
                      alt={product.productName}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <div className="flex items-center justify-center" style={{ width: '100%', height: '100%', color: '#9ca3af' }}>No Image</div>
                  )}
                  <div style={{ position: 'absolute', top: '12px', right: '12px' }}>
                    <button
                      onClick={() => setStatusConfirmId(product._id)}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '8px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        backgroundColor: product.isActive ? '#dcfce7' : '#fee2e2',
                        color: product.isActive ? '#16a34a' : '#ef4444',
                        border: 'none',
                        cursor: 'pointer',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                      }}>
                      {product.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </div>
                </div>
                
                <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <h3 style={{ fontSize: '1.1rem', margin: '0 0 8px', fontWeight: 700, color: '#111827', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{product.productName}</h3>
                  
                  <div className="flex justify-between" style={{ fontSize: '0.85rem', color: '#6b7280', marginBottom: '16px', flex: 1 }}>
                    <span>Stock: <strong>{product.totalStock || 0}</strong></span>
                    <span>Sold: <strong>{product.totalSold || 0}</strong></span>
                  </div>
                  
                  <div className="flex gap-sm items-center" style={{ borderTop: '1px solid #f3f4f6', paddingTop: '16px' }}>
                    <Link to={`/admin/products/${product._id}/edit`} className="btn btn-outline" style={{ flex: 1, padding: '8px', fontSize: '0.85rem' }}>
                      <Edit size={16} /> Edit
                    </Link>
                    <Link to={`/admin/products/${product._id}/variants`} className="btn btn-outline" style={{ flex: 1, padding: '8px', fontSize: '0.85rem' }}>
                      Variants
                    </Link>
                    <button className="btn btn-outline" style={{ padding: '8px', color: '#ef4444', borderColor: '#fee2e2', background: '#fef2f2' }} onClick={() => handleDelete(product._id)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {products.length === 0 && (
              <div style={{ padding: '60px 20px', textAlign: 'center', background: '#fff', borderRadius: '16px', border: '1px solid #e5e7eb', gridColumn: '1 / -1' }}>
                <Package size={48} style={{ margin: '0 auto 16px', color: '#d1d5db' }} />
                <h3 style={{ fontSize: '1.25rem', margin: '0 0 8px' }}>No products found</h3>
                <p style={{ color: '#6b7280', margin: 0 }}>Add a new product to start selling.</p>
              </div>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex justify-between items-center" style={{ padding: '16px', marginTop: '24px', background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb' }}>
              <button
                className="btn btn-outline"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </button>
              <span>Page {page} of {totalPages}</span>
              <button
                className="btn btn-outline"
                disabled={page === totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* Status Confirmation Modal */}
      {statusConfirmId && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div style={{
            backgroundColor: 'var(--color-white)', padding: '24px', borderRadius: '16px',
            width: '100%', maxWidth: '380px', margin: '16px'
          }}>
            <h3 style={{ marginBottom: '12px' }}>Confirm Status Change</h3>
            <p style={{ fontSize: '0.9rem', color: '#6b7280', marginBottom: '24px' }}>
              Are you sure you want to toggle the status of this product?
            </p>
            <div className="flex gap-sm">
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={async () => {
                try {
                  const product = products.find(p => p._id === statusConfirmId);
                  await api.patch(`/products/${statusConfirmId}/status`, { status: !product?.isActive });
                  fetchProducts();
                } catch {
                  toast.error('Failed to update product status');
                }
                setStatusConfirmId(null);
              }}>Confirm</button>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setStatusConfirmId(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Action Confirmation Modal */}
      {bulkConfirmOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div style={{
            backgroundColor: 'var(--color-white)', padding: '28px', borderRadius: '16px',
            width: '100%', maxWidth: '420px', margin: '16px',
            boxShadow: '0 20px 60px rgba(0,0,0,0.2)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <AlertTriangle size={22} color="#d97706" />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>Confirm Bulk Action</h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#6b7280' }}>{selectedProducts.length} products selected</p>
              </div>
            </div>
            <p style={{ fontSize: '0.9rem', color: '#374151', marginBottom: '24px' }}>
              {bulkAction === 'delete' 
                ? `Are you sure you want to delete ${selectedProducts.length} product${selectedProducts.length !== 1 ? 's' : ''}? This cannot be undone.`
                : `Are you sure you want to ${bulkAction} ${selectedProducts.length} product${selectedProducts.length !== 1 ? 's' : ''}?`
              }
            </p>
            <div className="flex gap-sm">
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={async () => {
                try {
                  const promises = selectedProducts.map(id => 
                    bulkAction === 'delete'
                      ? api.delete(`/products/${id}`)
                      : api.patch(`/products/${id}/status`, { status: bulkAction === 'activate' })
                  );
                  await Promise.all(promises);
                  toast.success(`Successfully ${bulkAction === 'delete' ? 'deleted' : 'updated'} ${selectedProducts.length} products`);
                  setSelectedProducts([]);
                  setBulkAction('');
                  fetchProducts();
                } catch {
                  toast.error('Failed to perform bulk action');
                }
                setBulkConfirmOpen(false);
              }}>
                {bulkAction === 'delete' ? 'Delete All' : `Apply to All`}
              </button>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setBulkConfirmOpen(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProducts;
