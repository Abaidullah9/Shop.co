import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Edit, Trash2, UploadCloud, Package } from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../services/api';


const AdminProducts = () => {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchFilter, setSearchFilter] = useState('');
  const navigate = useNavigate();
  const limit = 10;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/products?page=${page}&limit=${limit}&search=${searchFilter}`);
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
  }, [page, searchFilter]);

  useEffect(() => {
    fetchProducts();
  }, [page, searchFilter, fetchProducts]);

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
        
        <div className="flex gap-sm items-center">
          <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--color-gray-600)', whiteSpace: 'nowrap' }}>Filter by:</span>
          <input 
            type="text" 
            className="input" 
            placeholder="Search products..." 
            style={{ padding: '8px 12px', fontSize: '0.875rem', width: '250px' }}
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
                      onClick={async () => {
                        try {
                          await api.patch(`/products/${product._id}/status`, { status: !product.isActive });
                          fetchProducts();
                        } catch (error) {
                          console.error(error);
                          toast.error('Failed to update product status');
                        }
                      }}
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
    </div>
  );
};

export default AdminProducts;
