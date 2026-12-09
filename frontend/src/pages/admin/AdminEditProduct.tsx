import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import type { Brand, Category, ProductImage } from '@shared/types';
import api from '../../services/api';

const DRESS_STYLES = ['Casual', 'Formal', 'Party', 'Gym'] as const;

const AdminEditProduct = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [initialLoading, setInitialLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);

  const [formData, setFormData] = useState({
    productName: '',
    productDescription: '',
    categoryId: '',
    brandId: '',
    style: [] as string[],
    isNewArrival: false,
  });
  const [existingImages, setExistingImages] = useState<ProductImage[]>([]);
  const [newImages, setNewImages] = useState<FileList | null>(null);
  const [newImagePreviews, setNewImagePreviews] = useState<string[]>([]);

  useEffect(() => {
    return () => {
      newImagePreviews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [newImagePreviews]);

  useEffect(() => {
    const controller = new AbortController();
    const fetchInitialData = async () => {
      try {
        const [catRes, brandRes, prodRes] = await Promise.all([
          api.get('/categories', { signal: controller.signal }),
          api.get('/brands', { signal: controller.signal }),
          api.get(`/products/${id}`, { signal: controller.signal }),
        ]);
        setCategories(catRes.data.data || []);
        setBrands(brandRes.data.data || []);

        const product = prodRes.data.data;
        setFormData({
          productName: product.productName || '',
          productDescription: product.productDescription || '',
          categoryId: product.categoryId?._id || product.categoryId || '',
          brandId: product.brandId?._id || product.brandId || '',
          style: Array.isArray(product.style) ? product.style : [],
          isNewArrival: Boolean(product.isNewArrival),
        });
        setExistingImages(product.productImages || []);
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'CanceledError') return;
        toast.error('Failed to load product data');
        navigate('/admin/products');
      } finally {
        if (!controller.signal.aborted) setInitialLoading(false);
      }
    };
    void fetchInitialData();
    return () => controller.abort();
  }, [id, navigate]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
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
      setNewImages(e.target.files);
      const newPreviews = Array.from(e.target.files).map((file) => URL.createObjectURL(file));
      newImagePreviews.forEach((url) => URL.revokeObjectURL(url));
      setNewImagePreviews(newPreviews);
    }
  };

  const handleRemoveExistingImage = (index: number) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== index));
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
      data.append('isNewArrival', String(formData.isNewArrival));
      formData.style.forEach((s) => data.append('style', s));
      data.append('existingImages', JSON.stringify(existingImages));

      if (newImages) {
        for (let i = 0; i < newImages.length; i++) {
          data.append('images', newImages[i]);
        }
      }

      await api.put(`/products/${id}`, data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Product updated');
      navigate('/admin/products');
    } catch (error: unknown) {
      const axiosErr = error as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || 'Failed to update product.');
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="admin-card" style={{ maxWidth: '640px' }} aria-busy="true" aria-label="Loading product">
        <div className="skeleton" style={{ height: '32px', width: '40%', marginBottom: '20px' }} />
        <div className="skeleton" style={{ height: '320px' }} />
      </div>
    );
  }

  return (
    <div className="admin-edit-product">
      <div className="admin-page-header">
        <div className="flex items-center gap-md">
          <button type="button" className="btn-back" onClick={() => navigate('/admin/products')}>
            ← Products
          </button>
          <div>
            <h1 className="admin-page-title">Edit Product</h1>
            <p className="admin-page-sub">Update product details, style tags, and gallery imagery.</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="admin-card" style={{ maxWidth: '640px' }}>
        <div className="input-group">
          <label htmlFor="edit-prod-name" className="label">Product Name *</label>
          <input
            id="edit-prod-name"
            className="input"
            type="text"
            name="productName"
            value={formData.productName}
            onChange={handleChange}
            required
          />
        </div>

        <div className="input-group">
          <label htmlFor="edit-prod-desc" className="label">Description *</label>
          <textarea
            id="edit-prod-desc"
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
            <label htmlFor="edit-prod-cat" className="label">Category *</label>
            <select
              id="edit-prod-cat"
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
            <label htmlFor="edit-prod-brand" className="label">Brand *</label>
            <select
              id="edit-prod-brand"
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

        {existingImages.length > 0 && (
          <div className="input-group">
            <span className="label">Current Images</span>
            <div className="flex gap-sm flex-wrap">
              {existingImages.map((img, idx) => (
                <div key={img._id || `${img.url}-${idx}`} style={{ position: 'relative', width: '76px', height: '90px' }}>
                  <img
                    src={img.url}
                    alt={`Existing preview ${idx + 1}`}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      borderRadius: '8px',
                      border: img.isPrimary ? '2px solid var(--color-ink)' : '1px solid var(--color-border)',
                    }}
                  />
                  <button
                    type="button"
                    aria-label={`Remove image ${idx + 1}`}
                    onClick={() => handleRemoveExistingImage(idx)}
                    style={{
                      position: 'absolute',
                      top: '-6px',
                      right: '-6px',
                      background: 'var(--color-danger)',
                      color: '#fff',
                      borderRadius: '50%',
                      width: '22px',
                      height: '22px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '12px',
                      fontWeight: 700,
                    }}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="input-group" style={{ marginBottom: '24px' }}>
          <label htmlFor="edit-prod-images" className="label">Add New Images</label>
          <input
            id="edit-prod-images"
            type="file"
            multiple
            accept="image/*"
            onChange={handleImageChange}
            className="input"
            style={{ padding: '8px' }}
          />
          {newImagePreviews.length > 0 && (
            <div className="flex gap-sm flex-wrap" style={{ marginTop: '12px' }}>
              {newImagePreviews.map((url, idx) => (
                <img
                  key={url}
                  src={url}
                  alt={`New upload ${idx + 1}`}
                  style={{ width: '76px', height: '90px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--color-border)' }}
                />
              ))}
            </div>
          )}
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Saving Changes...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
};

export default AdminEditProduct;
