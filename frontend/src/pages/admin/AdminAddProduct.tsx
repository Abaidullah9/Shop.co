import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const AdminAddProduct = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);

  const [formData, setFormData] = useState({
    productName: '',
    productDescription: '',
    categoryId: '',
    brandId: '',
    isActive: true,
  });
  const [images, setImages] = useState<FileList | null>(null);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);

  useEffect(() => {
    const fetchSelectData = async () => {
      try {
        const [catRes, brandRes] = await Promise.all([
          api.get('/categories'),
          api.get('/brands') // Assuming a brands endpoint exists
        ]);
        setCategories(catRes.data.data);
        setBrands(brandRes.data.data || []);
      } catch (error) {
        console.error('Failed to load form dependencies', error);
      }
    };
    fetchSelectData();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setImages(e.target.files);
      const newPreviews = Array.from(e.target.files).map(file => URL.createObjectURL(file));
      
      // Cleanup old previews
      imagePreviews.forEach(url => URL.revokeObjectURL(url));
      setImagePreviews(newPreviews);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const data = new FormData();
      data.append('productName', formData.productName);
      data.append('productDescription', formData.productDescription);
      data.append('categoryId', formData.categoryId);
      if (formData.brandId) data.append('brandId', formData.brandId);
      data.append('isActive', formData.isActive.toString());
      
      if (images) {
        for (let i = 0; i < images.length; i++) {
          data.append('images', images[i]);
        }
      }

      await api.post('/products', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      toast.success('Product created successfully!');
      navigate('/admin/products');
    } catch (error: any) {
      console.error('Failed to create product:', error);
      toast.error(error.response?.data?.message || 'Failed to create product. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-add-product" style={{ position: 'relative' }}>
      <div className="flex justify-between items-center" style={{ marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div className="flex items-center gap-md">
          <button className="btn-back hide-desktop" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Add New Product</h1>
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

        <div className="input-group" style={{ marginBottom: '24px' }}>
          <label className="label">Product Images</label>
          <input type="file" multiple accept="image/*" onChange={handleImageChange} className="input" style={{ padding: '8px' }} />
          <small style={{ color: 'var(--color-gray-500)' }}>Select multiple images. First image will be primary.</small>
          
          {imagePreviews.length > 0 && (
            <div className="flex gap-sm" style={{ marginTop: '16px', flexWrap: 'wrap' }}>
              {imagePreviews.map((url, idx) => (
                <div key={idx} style={{ position: 'relative', width: '80px', height: '80px' }}>
                  <img src={url} alt={`Preview ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '8px', border: idx === 0 ? '2px solid var(--color-primary)' : '1px solid var(--color-gray-200)' }} />
                  {idx === 0 && <span style={{ position: 'absolute', bottom: '-20px', left: 0, fontSize: '0.75rem', color: 'var(--color-primary)', fontWeight: 500 }}>Primary</span>}
                </div>
              ))}
            </div>
          )}
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Creating...' : 'Create Product'}
        </button>
      </form>
    </div>
  );
};

export default AdminAddProduct;
