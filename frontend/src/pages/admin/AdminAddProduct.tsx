import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import type { Brand, Category } from '@shared/types';
import api from '../../services/api';

const DRESS_STYLES = ['Casual', 'Formal', 'Party', 'Gym'] as const;

const AdminAddProduct = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);

  const [formData, setFormData] = useState({
    productName: '',
    productDescription: '',
    categoryId: '',
    brandId: '',
    style: [] as string[],
    isActive: true,
    isNewArrival: true,
  });
  const [images, setImages] = useState<FileList | null>(null);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);

  useEffect(() => {
    return () => {
      imagePreviews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [imagePreviews]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      api.get('/categories', { signal: controller.signal }),
      api.get('/brands', { signal: controller.signal }),
    ])
      .then(([catRes, brandRes]) => {
        setCategories(catRes.data.data || []);
        setBrands(brandRes.data.data || []);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const toggleStyle = (styleName: string) => {
    setFormData((prev) => ({
      ...prev,
      style: prev.style.includes(styleName)
        ? prev.style.filter((s) => s !== styleName)
        : [...prev.style, styleName],
    }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setImages(e.target.files);
      const newPreviews = Array.from(e.target.files).map((file) => URL.createObjectURL(file));
      imagePreviews.forEach((url) => URL.revokeObjectURL(url));
      setImagePreviews(newPreviews);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const data = new FormData();
      data.append('productName', formData.productName.trim());
      data.append('productDescription', formData.productDescription.trim());
      data.append('categoryId', formData.categoryId);
      data.append('brandId', formData.brandId);
      data.append('isActive', String(formData.isActive));
      data.append('isNewArrival', String(formData.isNewArrival));
      formData.style.forEach((s) => data.append('style', s));

      if (images) {
        for (let i = 0; i < images.length; i++) {
          data.append('images', images[i]);
        }
      }

      await api.post('/products', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      toast.success('Product created');
      navigate('/admin/products');
    } catch (error: unknown) {
      const axiosErr = error as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || 'Failed to create product.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-add-product">
      <div className="admin-page-header">
        <div className="flex items-center gap-md">
          <button type="button" className="btn-back" onClick={() => navigate('/admin/products')}>
            ← Products
          </button>
          <div>
            <h1 className="admin-page-title">Add Product</h1>
            <p className="admin-page-sub">Create a new garment entry before adding size & color variants.</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="admin-card" style={{ maxWidth: '640px' }}>
        <div className="input-group">
          <label htmlFor="add-prod-name" className="label">Product Name *</label>
          <input
            id="add-prod-name"
            className="input"
            type="text"
            name="productName"
            value={formData.productName}
            onChange={handleChange}
            required
          />
        </div>

        <div className="input-group">
          <label htmlFor="add-prod-desc" className="label">Description *</label>
          <textarea
            id="add-prod-desc"
            className="input"
            name="productDescription"
            value={formData.productDescription}
            onChange={handleChange}
            rows={4}
            required
          />
        </div>

        <div className="admin-form-row">
          <div className="input-group">
            <label htmlFor="add-prod-cat" className="label">Category *</label>
            <select
              id="add-prod-cat"
              className="input"
              name="categoryId"
              value={formData.categoryId}
              onChange={handleChange}
              required
            >
              <option value="">Select Category</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.categoryName}
                </option>
              ))}
            </select>
          </div>

          <div className="input-group">
            <label htmlFor="add-prod-brand" className="label">Brand *</label>
            <select
              id="add-prod-brand"
              className="input"
              name="brandId"
              value={formData.brandId}
              onChange={handleChange}
              required
            >
              <option value="">Select Brand</option>
              {brands.map((brand) => (
                <option key={brand._id} value={brand._id}>
                  {brand.brandName}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="input-group">
          <span className="label">Dress Style</span>
          <div className="flex gap-xs flex-wrap">
            {DRESS_STYLES.map((st) => {
              const selected = formData.style.includes(st);
              return (
                <button
                  key={st}
                  type="button"
                  aria-pressed={selected}
                  className={`btn btn-sm ${selected ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => toggleStyle(st)}
                >
                  {st}
                </button>
              );
            })}
          </div>
        </div>

        <div className="input-group">
          <label className="checkbox-wrapper">
            <input
              type="checkbox"
              checked={formData.isNewArrival}
              onChange={(e) => setFormData((prev) => ({ ...prev, isNewArrival: e.target.checked }))}
            />
            Feature in New Arrivals
          </label>
        </div>

        <div className="input-group" style={{ marginBottom: '24px' }}>
          <label htmlFor="add-prod-images" className="label">Product Images</label>
          <input
            id="add-prod-images"
            type="file"
            multiple
            accept="image/*"
            onChange={handleImageChange}
            className="input"
            style={{ padding: '8px' }}
          />
          <small style={{ color: 'var(--color-gray-500)', display: 'block', marginTop: '6px' }}>
            First uploaded image is used as the primary catalog thumbnail.
          </small>

          {imagePreviews.length > 0 && (
            <div className="flex gap-sm flex-wrap" style={{ marginTop: '14px' }}>
              {imagePreviews.map((url, idx) => (
                <div key={url} style={{ position: 'relative', width: '76px', height: '90px' }}>
                  <img
                    src={url}
                    alt={`Preview ${idx + 1}`}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      borderRadius: '8px',
                      border: idx === 0 ? '2px solid var(--color-ink)' : '1px solid var(--color-border)',
                    }}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Creating Product...' : 'Create Product'}
        </button>
      </form>
    </div>
  );
};

export default AdminAddProduct;
