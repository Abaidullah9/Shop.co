import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Trash2 } from 'lucide-react';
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
  const [existingImages, setExistingImages] = useState<any[]>([]);
  const [newImages, setNewImages] = useState<FileList | null>(null);
  const [newImagePreviews, setNewImagePreviews] = useState<string[]>([]);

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
        setExistingImages(product.productImages || []);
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

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setNewImages(e.target.files);
      const newPreviews = Array.from(e.target.files).map(file => URL.createObjectURL(file));
      newImagePreviews.forEach(url => URL.revokeObjectURL(url));
      setNewImagePreviews(newPreviews);
    }
  };

  const handleRemoveExistingImage = (index: number) => {
    setExistingImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const data = new FormData();
      data.append('productName', formData.productName);
      data.append('productDescription', formData.productDescription);
      data.append('categoryId', formData.categoryId);
      data.append('brandId', formData.brandId);
      
      // Send existing image URLs that should be kept
      data.append('existingImages', JSON.stringify(existingImages));
      
      if (newImages) {
        for (let i = 0; i < newImages.length; i++) {
          data.append('images', newImages[i]);
        }
      }

      await api.put(`/products/${id}`, data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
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

        {/* Existing Images */}
        {existingImages.length > 0 && (
          <div className="input-group" style={{ marginBottom: '16px' }}>
            <label className="label">Current Images</label>
            <div className="flex gap-sm flex-wrap">
              {existingImages.map((img: any, idx: number) => (
                <div key={idx} style={{ position: 'relative', width: '80px', height: '80px' }}>
                  <img src={img.url} alt={`Current ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '8px', border: img.isPrimary ? '2px solid var(--color-primary)' : '1px solid var(--color-gray-200)' }} />
                  {img.isPrimary && <span style={{ position: 'absolute', top: '-8px', right: '-8px', fontSize: '0.65rem', color: '#fff', background: 'var(--color-primary)', borderRadius: '50%', width: '18px', height: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>P</span>}
                  <button type="button" onClick={() => handleRemoveExistingImage(idx)} style={{ position: 'absolute', bottom: '-8px', left: '-8px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: '50%', width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: '12px' }}>
                    ×
                  </button>
                </div>
              ))}
            </div>
            <small style={{ color: 'var(--color-gray-500)' }}>Click × to remove an image. First image will remain primary unless all are removed.</small>
          </div>
        )}

        {/* New Images */}
        <div className="input-group" style={{ marginBottom: '24px' }}>
          <label className="label">Add New Images</label>
          <input type="file" multiple accept="image/*" onChange={handleImageChange} className="input" style={{ padding: '8px' }} />
          {newImagePreviews.length > 0 && (
            <div className="flex gap-sm flex-wrap" style={{ marginTop: '12px' }}>
              {newImagePreviews.map((url, idx) => (
                <img key={idx} src={url} alt={`New ${idx + 1}`} style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--color-gray-200)' }} />
              ))}
            </div>
          )}
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
};

export default AdminEditProduct;
