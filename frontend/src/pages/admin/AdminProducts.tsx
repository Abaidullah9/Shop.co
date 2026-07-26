import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Edit, UploadCloud } from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../services/api';
import Papa from 'papaparse';

const AdminProducts = () => {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchFilter, setSearchFilter] = useState('');
  const navigate = useNavigate();
  const limit = 10;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchProducts = async () => {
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
  };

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

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          toast.loading('Uploading products...', { id: 'csv-upload' });
          const res = await api.post('/products/bulk', { products: results.data });
          toast.success(res.data.message || 'Upload complete', { id: 'csv-upload' });
          fetchProducts();
        } catch (error: any) {
          console.error(error);
          toast.error(error.response?.data?.message || 'Failed to upload CSV', { id: 'csv-upload' });
        } finally {
          if (fileInputRef.current) fileInputRef.current.value = '';
        }
      },
      error: (error) => {
        console.error(error);
        toast.error('Failed to parse CSV');
      }
    });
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
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Status</th>
                <th>Total Stock</th>
                <th>Total Sold</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product._id}>
                  <td>
                    <div className="flex items-center gap-sm">
                      <img
                        src={product.productImages?.[0]?.url || 'https://placehold.co/40x40'}
                        alt="Thumbnail"
                        style={{ width: '40px', height: '40px', borderRadius: '8px', objectFit: 'cover' }}
                      />
                      <span style={{ fontWeight: 500 }}>{product.productName}</span>
                    </div>
                  </td>
                  <td>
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
                        padding: '4px 12px',
                        borderRadius: '40px',
                        fontSize: '0.875rem',
                        backgroundColor: product.isActive ? '#d1fae5' : '#fee2e2',
                        color: product.isActive ? '#10b981' : '#ef4444',
                        border: 'none',
                        cursor: 'pointer'
                      }}>
                      {product.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td>{product.totalStock || 0}</td>
                  <td>{product.totalSold || 0}</td>
                  <td>
                    <Link to={`/admin/products/${product._id}/edit`} className="btn btn-outline" style={{ padding: '8px', marginRight: '8px' }}>
                      <Edit size={16} />
                    </Link>
                    <Link to={`/admin/products/${product._id}/variants`} className="btn btn-outline" style={{ padding: '8px', marginRight: '8px' }}>
                      Variants
                    </Link>
                    <button className="btn btn-outline" style={{ padding: '8px', color: '#ef4444', borderColor: '#ef4444' }} onClick={() => handleDelete(product._id)}>
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ padding: '32px', textAlign: 'center', color: 'var(--color-gray-500)' }}>
                    No products found. Add one to get started!
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {totalPages > 1 && (
            <div className="flex justify-between items-center" style={{ padding: '16px', borderTop: '1px solid var(--color-gray-100)' }}>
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
