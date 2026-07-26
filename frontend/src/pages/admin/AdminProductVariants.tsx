import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Plus, Trash2, ArrowLeft } from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const AdminProductVariants = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // For the new variant form
  const [colors, setColors] = useState<any[]>([]);
  const [sizes, setSizes] = useState<any[]>([]);
  const [newVariant, setNewVariant] = useState({
    colorId: '',
    sizeId: '',
    sku: '',
    variantPrice: '',
    stockQuantity: '',
    isActive: true
  });

  const fetchProductAndVariants = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/products/${id}`);
      setProduct(res.data.data);
    } catch (error) {
      console.error('Failed to fetch product', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProductAndVariants();
    
    // Fetch attributes for the dropdowns
    api.get('/colors').then(res => setColors(res.data.data)).catch(() => {});
    api.get('/sizes').then(res => setSizes(res.data.data)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleAddVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/productVariants', {
        ...newVariant,
        productId: id,
        variantPrice: Number(newVariant.variantPrice),
        stockQuantity: Number(newVariant.stockQuantity)
      });
      toast.success('Variant added successfully');
      setNewVariant({ colorId: '', sizeId: '', sku: '', variantPrice: '', stockQuantity: '', isActive: true });
      fetchProductAndVariants();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to add variant');
    }
  };

  const handleDeleteVariant = async (variantId: string) => {
    if (!window.confirm('Delete this variant?')) return;
    try {
      await api.delete(`/productVariants/${variantId}`);
      fetchProductAndVariants();
    } catch (error) {
      console.error(error);
      toast.error('Failed to delete variant');
    }
  };

  if (loading) return <div>Loading variants...</div>;
  if (!product) return <div>Product not found</div>;

  return (
    <div className="admin-variants" style={{ position: 'relative' }}>
      <div className="flex justify-between items-center" style={{ marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div className="flex items-center gap-md">
          <button className="btn-back hide-desktop" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Variants for {productName}</h1>
        </div>
      </div>
      <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {/* Existing Variants Table */}
        <div className="admin-table-wrapper" style={{ flex: 2, minWidth: '300px' }}>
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
              {product.variants?.map((variant: any) => (
                <tr key={variant._id}>
                  <td>{variant.sku}</td>
                  <td>{variant.colorId?.productColorName || 'N/A'}</td>
                  <td>{variant.sizeId?.sizeName || 'N/A'}</td>
                  <td>${variant.variantPrice}</td>
                  <td>
                    <input 
                      type="number" 
                      min="0"
                      defaultValue={variant.stockQuantity}
                      onBlur={async (e) => {
                        const newQty = parseInt(e.target.value, 10);
                        if (isNaN(newQty) || newQty < 0 || newQty === variant.stockQuantity) return;
                        try {
                          await api.put(`/productVariants/${variant._id}`, { stockQuantity: newQty });
                          toast.success('Stock updated');
                          fetchProductAndVariants();
                        } catch (error) {
                          console.error(error);
                          toast.error('Failed to update stock');
                          e.target.value = String(variant.stockQuantity); // Revert
                        }
                      }}
                      style={{ 
                        width: '70px', 
                        padding: '6px 8px',
                        border: '1px solid var(--color-gray-300)',
                        borderRadius: '8px',
                        fontSize: '0.875rem',
                        textAlign: 'center',
                        outline: 'none'
                      }}
                    />
                  </td>
                  <td>
                    <button 
                      onClick={async () => {
                        try {
                          await api.patch(`/productVariants/${variant._id}/status`, { status: !variant.isActive });
                          fetchProductAndVariants();
                        } catch (error) {
                          console.error(error);
                          toast.error('Failed to update status');
                        }
                      }}
                      style={{ 
                        padding: '4px 12px', 
                        borderRadius: '40px', 
                        fontSize: '0.875rem', 
                        backgroundColor: variant.isActive ? '#d1fae5' : '#fee2e2', 
                        color: variant.isActive ? '#10b981' : '#ef4444',
                        border: 'none',
                        cursor: 'pointer'
                      }}>
                      {variant.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td>
                    <button className="btn btn-outline" style={{ padding: '8px', color: '#ef4444', borderColor: '#ef4444' }} onClick={() => handleDeleteVariant(variant._id)}>
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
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

        {/* Add New Variant Form */}
        <div style={{ flex: 1, backgroundColor: 'var(--color-white)', padding: '24px', borderRadius: '12px', border: '1px solid var(--color-gray-100)' }}>
          <h3 style={{ marginBottom: '16px' }}><Plus size={20} style={{ verticalAlign: 'middle' }}/> Add Variant</h3>
          <form onSubmit={handleAddVariant}>
            <div className="input-group" style={{ marginBottom: '12px' }}>
              <label className="label">SKU *</label>
              <input type="text" className="input" value={newVariant.sku} onChange={e => setNewVariant({...newVariant, sku: e.target.value})} required />
            </div>
            
            <div className="flex gap-sm" style={{ marginBottom: '12px' }}>
              <div className="input-group" style={{ flex: 1 }}>
                <label className="label">Color *</label>
                <select className="input" value={newVariant.colorId} onChange={e => setNewVariant({...newVariant, colorId: e.target.value})} required>
                  <option value="">Select</option>
                  {colors.map(c => <option key={c._id} value={c._id}>{c.productColorName}</option>)}
                </select>
              </div>
              <div className="input-group" style={{ flex: 1 }}>
                <label className="label">Size *</label>
                <select className="input" value={newVariant.sizeId} onChange={e => setNewVariant({...newVariant, sizeId: e.target.value})} required>
                  <option value="">Select</option>
                  {sizes.map(s => <option key={s._id} value={s._id}>{s.sizeName}</option>)}
                </select>
              </div>
            </div>

            <div className="flex gap-sm" style={{ marginBottom: '24px' }}>
              <div className="input-group" style={{ flex: 1 }}>
                <label className="label">Price ($) *</label>
                <input type="number" className="input" min="0" step="0.01" value={newVariant.variantPrice} onChange={e => setNewVariant({...newVariant, variantPrice: e.target.value})} required />
              </div>
              <div className="input-group" style={{ flex: 1 }}>
                <label className="label">Stock *</label>
                <input type="number" className="input" min="0" value={newVariant.stockQuantity} onChange={e => setNewVariant({...newVariant, stockQuantity: e.target.value})} required />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Save Variant</button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdminProductVariants;
