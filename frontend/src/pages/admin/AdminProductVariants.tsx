import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import type { Color, Product, ProductVariant, Size } from '@shared/types';
import api from '../../services/api';
import Modal from '../../components/Modal';

const AdminProductVariants = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleteVariantTarget, setDeleteVariantTarget] = useState<ProductVariant | null>(null);

  const [colors, setColors] = useState<Color[]>([]);
  const [sizes, setSizes] = useState<Size[]>([]);
  const [newVariant, setNewVariant] = useState({
    colorId: '',
    sizeId: '',
    sku: '',
    variantPrice: '',
    stockQuantity: '',
    isActive: true,
  });

  const fetchProductAndVariants = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/products/${id}`);
      setProduct(res.data.data);
    } catch {
      toast.error('Failed to load product variants');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void fetchProductAndVariants();
    const controller = new AbortController();
    api.get('/colors', { signal: controller.signal }).then((res) => setColors(res.data.data || [])).catch(() => {});
    api.get('/sizes', { signal: controller.signal }).then((res) => setSizes(res.data.data || [])).catch(() => {});
    return () => controller.abort();
  }, [fetchProductAndVariants]);

  const handleAddVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/productVariants', {
        ...newVariant,
        productId: id,
        variantPrice: Number(newVariant.variantPrice),
        stockQuantity: Number(newVariant.stockQuantity),
      });
      toast.success('Variant added');
      setNewVariant({ colorId: '', sizeId: '', sku: '', variantPrice: '', stockQuantity: '', isActive: true });
      await fetchProductAndVariants();
    } catch (error: unknown) {
      const axiosErr = error as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || 'Failed to add variant');
    }
  };

  const executeDeleteVariant = async () => {
    if (!deleteVariantTarget) return;
    const vid = deleteVariantTarget._id;
    setDeleteVariantTarget(null);
    try {
      await api.delete(`/productVariants/${vid}`);
      toast.success('Variant deleted');
      await fetchProductAndVariants();
    } catch {
      toast.error('Failed to delete variant');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-md" aria-busy="true" aria-label="Loading variants">
        <div className="skeleton" style={{ height: '36px', width: '260px' }} />
        <div className="skeleton" style={{ height: '280px' }} />
      </div>
    );
  }

  if (!product) {
    return <div className="admin-card empty-state">Product not found.</div>;
  }

  return (
    <div className="admin-variants">
      <div className="admin-page-header">
        <div className="flex items-center gap-md">
          <button type="button" className="btn-back" onClick={() => navigate('/admin/products')}>
            ← Products
          </button>
          <div>
            <h1 className="admin-page-title">{product.productName}</h1>
            <p className="admin-page-sub">Manage SKUs, pricing, and inventory levels by color and size.</p>
          </div>
        </div>
      </div>

      <div className="admin-split-layout">
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Color</th>
                <th>Size</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {(product.variants || []).map((variant: ProductVariant) => {
                const colorName =
                  typeof variant.colorId === 'object' && variant.colorId !== null
                    ? variant.colorId.productColorName || variant.colorId.colorName || 'N/A'
                    : 'N/A';
                const sizeName =
                  typeof variant.sizeId === 'object' && variant.sizeId !== null
                    ? variant.sizeId.sizeName
                    : 'N/A';

                return (
                  <tr key={variant._id}>
                    <td className="font-mono" style={{ fontSize: '0.8rem' }}>{variant.sku}</td>
                    <td>{colorName}</td>
                    <td>{sizeName}</td>
                    <td className="tabular-nums" style={{ fontWeight: 600 }}>${Number(variant.variantPrice).toFixed(2)}</td>
                    <td>
                      <input
                        type="number"
                        min={0}
                        aria-label={`Stock quantity for SKU ${variant.sku}`}
                        defaultValue={variant.stockQuantity}
                        onBlur={async (e) => {
                          const newQty = parseInt(e.target.value, 10);
                          if (Number.isNaN(newQty) || newQty < 0 || newQty === variant.stockQuantity) return;
                          try {
                            await api.put(`/productVariants/${variant._id}`, { stockQuantity: newQty });
                            toast.success('Stock updated');
                            await fetchProductAndVariants();
                          } catch {
                            toast.error('Failed to update stock');
                            e.target.value = String(variant.stockQuantity);
                          }
                        }}
                        className="input tabular-nums"
                        style={{ width: '78px', padding: '6px 8px', minHeight: '34px', textAlign: 'center' }}
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`admin-pill ${variant.isActive ? 'active' : 'inactive'}`}
                        onClick={async () => {
                          try {
                            await api.patch(`/productVariants/${variant._id}/status`, { status: !variant.isActive });
                            await fetchProductAndVariants();
                          } catch {
                            toast.error('Failed to update status');
                          }
                        }}
                      >
                        {variant.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="admin-icon-btn danger"
                        aria-label={`Delete variant ${variant.sku}`}
                        onClick={() => setDeleteVariantTarget(variant)}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {(!product.variants || product.variants.length === 0) && (
                <tr>
                  <td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: 'var(--color-gray-500)' }}>
                    No variants added yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="admin-card">
          <h2 className="admin-card-title">
            <Plus size={18} aria-hidden="true" /> Add Variant
          </h2>
          <form onSubmit={handleAddVariant}>
            <div className="input-group">
              <label htmlFor="var-sku" className="label">SKU *</label>
              <input
                id="var-sku"
                type="text"
                className="input"
                value={newVariant.sku}
                onChange={(e) => setNewVariant({ ...newVariant, sku: e.target.value })}
                required
              />
            </div>

            <div className="admin-form-row">
              <div className="input-group">
                <label htmlFor="var-color" className="label">Color *</label>
                <select
                  id="var-color"
                  className="input"
                  value={newVariant.colorId}
                  onChange={(e) => setNewVariant({ ...newVariant, colorId: e.target.value })}
                  required
                >
                  <option value="">Select</option>
                  {colors.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.productColorName || c.colorName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="input-group">
                <label htmlFor="var-size" className="label">Size *</label>
                <select
                  id="var-size"
                  className="input"
                  value={newVariant.sizeId}
                  onChange={(e) => setNewVariant({ ...newVariant, sizeId: e.target.value })}
                  required
                >
                  <option value="">Select</option>
                  {sizes.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.sizeName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="admin-form-row">
              <div className="input-group">
                <label htmlFor="var-price" className="label">Price ($) *</label>
                <input
                  id="var-price"
                  type="number"
                  className="input"
                  min="0"
                  step="0.01"
                  value={newVariant.variantPrice}
                  onChange={(e) => setNewVariant({ ...newVariant, variantPrice: e.target.value })}
                  required
                />
              </div>
              <div className="input-group">
                <label htmlFor="var-stock" className="label">Stock *</label>
                <input
                  id="var-stock"
                  type="number"
                  className="input"
                  min="0"
                  value={newVariant.stockQuantity}
                  onChange={(e) => setNewVariant({ ...newVariant, stockQuantity: e.target.value })}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Save Variant
            </button>
          </form>
        </div>
      </div>

      <Modal
        isOpen={Boolean(deleteVariantTarget)}
        onClose={() => setDeleteVariantTarget(null)}
        title="Delete Variant?"
        maxWidth="380px"
      >
        <p style={{ color: 'var(--color-gray-600)', fontSize: '0.9rem', marginBottom: '22px' }}>
          Remove SKU <strong className="font-mono">{deleteVariantTarget?.sku}</strong> from this product?
        </p>
        <div className="flex gap-sm">
          <button type="button" className="btn btn-danger flex-1" onClick={() => void executeDeleteVariant()}>
            Delete
          </button>
          <button type="button" className="btn btn-outline flex-1" onClick={() => setDeleteVariantTarget(null)}>
            Cancel
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default AdminProductVariants;
