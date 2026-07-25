import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Plus, Edit } from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const AdminProducts = () => {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 10;

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/products?page=${page}&limit=${limit}`);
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
  }, [page]);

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

  return (
    <div className="admin-products">
      <div className="flex justify-between items-center" style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Products</h1>
        <Link to="/admin/products/new" className="btn btn-primary flex items-center gap-xs">
          <Plus size={20} /> Add Product
        </Link>
      </div>

      {loading ? (
        <div>Loading products...</div>
      ) : (
        <div style={{ backgroundColor: 'var(--color-white)', borderRadius: '12px', border: '1px solid var(--color-gray-100)', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead style={{ backgroundColor: 'var(--color-gray-50)', borderBottom: '1px solid var(--color-gray-100)' }}>
              <tr>
                <th style={{ padding: '16px' }}>Product</th>
                <th style={{ padding: '16px' }}>Status</th>
                <th style={{ padding: '16px' }}>Total Sold</th>
                <th style={{ padding: '16px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product._id} style={{ borderBottom: '1px solid var(--color-gray-100)' }}>
                  <td style={{ padding: '16px' }}>
                    <div className="flex items-center gap-sm">
                      <img 
                        src={product.productImages?.[0]?.url || 'https://placehold.co/40x40'} 
                        alt="Thumbnail" 
                        style={{ width: '40px', height: '40px', borderRadius: '8px', objectFit: 'cover' }} 
                      />
                      <span style={{ fontWeight: 500 }}>{product.productName}</span>
                    </div>
                  </td>
                  <td style={{ padding: '16px' }}>
                    <span style={{ padding: '4px 12px', borderRadius: '40px', fontSize: '0.875rem', backgroundColor: product.isActive ? '#d1fae5' : '#fee2e2', color: product.isActive ? '#10b981' : '#ef4444' }}>
                      {product.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td style={{ padding: '16px' }}>{product.totalSold || 0}</td>
                  <td style={{ padding: '16px', textAlign: 'right' }}>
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
