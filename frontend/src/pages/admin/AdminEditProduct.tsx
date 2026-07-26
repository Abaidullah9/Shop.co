import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const AdminEditProduct = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  
  const [formData, setFormData] = useState({
    productName: '',
    productDescription: '',
    categoryId: '',
    brandId: '',
  });

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [catRes, brandRes, prodRes] = await Promise.all([
          api.get('/categories'),
          api.get('/brands'),
          api.get(`/products/${id}`)
        ]);
        setCategories(catRes.data.data);
        setBrands(brandRes.data.data);
        
        // Backend returns the product directly at .data (getProductById)
        const product = prodRes.data.data;
        setFormData({
          productName: product.productName || '',
          productDescription: product.productDescription || '',
          categoryId: product.categoryId?._id || product.categoryId || '',
          brandId: product.brandId?._id || product.brandId || '',
        });
      } catch (error) {
        console.error(error);
        toast.error('Failed to load product data');
        navigate('/admin/products');
      }
    };
    fetchInitialData();
  }, [id, navigate]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await api.put(`/products/${id}`, formData);
      toast.success('Product updated successfully!');
      navigate('/admin/products');
    } catch (error: any) {
      console.error('Failed to update product:', error);
      toast.error(error.response?.data?.message || 'Failed to update product. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-edit-product" style={{ position: 'relative' }}>
      <div className="flex justify-between items-center" style={{ marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div className="flex items-center gap-md">
          <button className="btn-back hide-desktop" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Edit Product</h1>
        </div>
      </div>
      
      <form onSubmit={handleSubmit} style={{ backgroundColor: 'var(--color-white)', padding: '32px', borderRadius: '12px', border: '1px solid var(--color-gray-100)', maxWidth: '600px' }}>
        
        <div className="input-group" style={{ marginBottom: '16px' }}>
          <label className="label">Product Name *</label>
          <input className="input" type="text" name="productName" value={formData.productName} onChange={handleChange} required />
        </div>

        <div className="input-group" style={{ marginBottom: '16px' }}>
          <label className="label">Description *</label>
          <textarea className="input" name="productDescription" value={formData.productDescription} onChange={handleChange} rows={4} required></textarea>
        </div>

        <div className="flex gap-md" style={{ marginBottom: '16px' }}>
          <div className="input-group" style={{ flex: 1 }}>
            <label className="label">Category *</label>
            <select className="input" name="categoryId" value={formData.categoryId} onChange={handleChange} required>
              <option value="">Select Category</option>
              {categories.map(cat => (
                <option key={cat._id} value={cat._id}>{cat.categoryName}</option>
              ))}
            </select>
          </div>

          <div className="input-group" style={{ flex: 1 }}>
            <label className="label">Brand</label>
            <select className="input" name="brandId" value={formData.brandId} onChange={handleChange}>
              <option value="">Select Brand</option>
              {brands.map(brand => (
                <option key={brand._id} value={brand._id}>{brand.brandName}</option>
              ))}
            </select>
          </div>
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px' }} disabled={loading}>
          {loading ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
};

export default AdminEditProduct;
