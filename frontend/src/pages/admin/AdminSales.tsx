import { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, CalendarX } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import type { Brand, Category, Product, Sale } from '@shared/types';
import api from '../../services/api';
import Modal from '../../components/Modal';

const AdminSales = () => {
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const [error, setError] = useState('');

  const [newSale, setNewSale] = useState({
    saleName: '',
    saleDescription: '',
    discountType: 'percentage',
    discountValue: '',
    applyOn: 'everything',
    startDate: '',
    endDate: '',
    productIds: [] as string[],
    categoryIds: [] as string[],
    brandIds: [] as string[],
  });

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [endConfirmId, setEndConfirmId] = useState<string | null>(null);

  const fetchSales = useCallback(async (signal?: AbortSignal) => {
    try {
      const [res, prodRes, catRes, brandRes] = await Promise.all([
        api.get('/sales', { signal }),
        api.get('/products?limit=100', { signal }),
        api.get('/categories', { signal }),
        api.get('/brands', { signal }),
      ]);
      setSales(res.data.data || []);
      setProducts(prodRes.data.data.products || []);
      setCategories(catRes.data.data || []);
      setBrands(brandRes.data.data || []);
      setError('');
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'CanceledError') return;
      setError('Failed to load sales data.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void fetchSales(controller.signal);
    return () => controller.abort();
  }, [fetchSales]);

  const handleAddSale = async (e: React.FormEvent) => {
    e.preventDefault();
    const discountVal = Number(newSale.discountValue);
    if (Number.isNaN(discountVal) || discountVal <= 0) {
      toast.error('Please enter a valid discount');
      return;
    }

    try {
      await api.post('/sales', {
        ...newSale,
        discountValue: discountVal,
        startDate: newSale.startDate ? new Date(newSale.startDate).toISOString() : new Date().toISOString(),
        endDate: newSale.endDate
          ? new Date(newSale.endDate).toISOString()
          : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      });
      toast.success('Sale campaign created');
      setNewSale({
        saleName: '',
        saleDescription: '',
        discountType: 'percentage',
        discountValue: '',
        applyOn: 'everything',
        startDate: '',
        endDate: '',
        productIds: [],
        categoryIds: [],
        brandIds: [],
      });
      await fetchSales();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || 'Failed to create sale');
    }
  };

  const handleToggleStatus = async (id: string, current: boolean) => {
    try {
      await api.patch(`/sales/${id}/status`, { status: !current });
      await fetchSales();
    } catch {
      toast.error('Failed to update sale status');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/sales/${id}`);
      setDeleteConfirmId(null);
      toast.success('Sale deleted');
      await fetchSales();
    } catch {
      toast.error('Failed to delete sale');
    }
  };

  const handleEndEarly = async (id: string) => {
    try {
      await api.patch(`/sales/${id}/status`, { status: false });
      await api.put(`/sales/${id}`, { endDate: new Date().toISOString() });
      toast.success('Sale ended early');
      setEndConfirmId(null);
      await fetchSales();
    } catch {
      toast.error('Failed to end sale');
    }
  };

  const handleEndAllExpired = async () => {
    const expiredActive = sales.filter((s) => new Date(s.endDate) <= new Date() && s.isActive);
    if (expiredActive.length === 0) {
      toast('No expired active sales found');
      return;
    }
    try {
      await Promise.all(expiredActive.map((s) => api.patch(`/sales/${s._id}/status`, { status: false })));
      toast.success(`Ended ${expiredActive.length} expired sale${expiredActive.length !== 1 ? 's' : ''}`);
      await fetchSales();
    } catch {
      toast.error('Failed to end expired sales');
    }
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString();

  return (
    <div className="admin-sales">
      <div className="admin-page-header">
        <div className="flex items-center gap-md">
          <button type="button" className="btn-back hide-desktop" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <div>
            <h1 className="admin-page-title">Sales & Promotions</h1>
            <p className="admin-page-sub">Schedule automatic storewide, category, brand, or product markdowns.</p>
          </div>
        </div>

        <div className="admin-toolbar">
          <button type="button" className="btn btn-outline btn-sm" onClick={() => void handleEndAllExpired()}>
            <CalendarX size={15} aria-hidden="true" /> End Expired
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="admin-alert-error">
          {error}
        </div>
      )}

      <div className="admin-split-layout">
        <div className="admin-table-wrapper">
          {loading ? (
            <div style={{ padding: '20px' }} className="flex flex-col gap-sm" aria-busy="true">
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton" style={{ height: '48px' }} />
              ))}
            </div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Campaign</th>
                  <th>Discount</th>
                  <th>Scope</th>
                  <th>Schedule</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((s) => {
                  const isScheduled = new Date(s.startDate) > new Date();
                  const isExpired = new Date(s.endDate) <= new Date();

                  return (
                    <tr key={s._id}>
                      <td style={{ fontWeight: 600 }}>{s.saleName}</td>
                      <td className="tabular-nums" style={{ fontWeight: 700 }}>
                        {s.discountType === 'percentage' ? `${s.discountValue}%` : `$${s.discountValue}`}
                      </td>
                      <td style={{ textTransform: 'capitalize' }}>{s.applyOn}</td>
                      <td style={{ fontSize: '0.825rem' }}>
                        {formatDate(s.startDate)} – {formatDate(s.endDate)}
                        {isScheduled && <span style={{ display: 'block', color: '#92400e', fontSize: '0.72rem', fontWeight: 600 }}>Scheduled</span>}
                        {isExpired && <span style={{ display: 'block', color: 'var(--color-danger)', fontSize: '0.72rem', fontWeight: 600 }}>Expired</span>}
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`admin-pill ${s.isActive ? 'active' : 'inactive'}`}
                          onClick={() => void handleToggleStatus(s._id, s.isActive)}
                        >
                          {s.isActive ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td>
                        <div className="flex gap-xs">
                          {!isExpired && s.isActive && (
                            <button
                              type="button"
                              className="admin-icon-btn"
                              aria-label={`End ${s.saleName} early`}
                              onClick={() => setEndConfirmId(s._id)}
                              title="End sale early"
                            >
                              <CalendarX size={14} aria-hidden="true" />
                            </button>
                          )}
                          <button
                            type="button"
                            className="admin-icon-btn danger"
                            aria-label={`Delete ${s.saleName}`}
                            onClick={() => setDeleteConfirmId(s._id)}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {sales.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ padding: '36px', textAlign: 'center', color: 'var(--color-gray-500)' }}>
                      No sales campaigns yet. Create one using the form.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        <div className="admin-card">
          <h2 className="admin-card-title">
            <Plus size={18} aria-hidden="true" /> New Sale
          </h2>
          <form onSubmit={handleAddSale}>
            <div className="input-group">
              <label htmlFor="sale-name" className="label">Sale Name *</label>
              <input
                id="sale-name"
                type="text"
                className="input"
                value={newSale.saleName}
                onChange={(e) => setNewSale({ ...newSale, saleName: e.target.value })}
                required
              />
            </div>

            <div className="input-group">
              <label htmlFor="sale-desc" className="label">Description</label>
              <input
                id="sale-desc"
                type="text"
                className="input"
                value={newSale.saleDescription}
                onChange={(e) => setNewSale({ ...newSale, saleDescription: e.target.value })}
              />
            </div>

            <div className="admin-form-row">
              <div className="input-group">
                <label htmlFor="sale-discount-type" className="label">Discount Type</label>
                <select
                  id="sale-discount-type"
                  className="input"
                  value={newSale.discountType}
                  onChange={(e) => setNewSale({ ...newSale, discountType: e.target.value })}
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed ($)</option>
                </select>
              </div>
              <div className="input-group">
                <label htmlFor="sale-discount-val" className="label">Value *</label>
                <input
                  id="sale-discount-val"
                  type="number"
                  className="input"
                  min="0"
                  step="0.01"
                  value={newSale.discountValue}
                  onChange={(e) => setNewSale({ ...newSale, discountValue: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="sale-apply-on" className="label">Apply To</label>
              <select
                id="sale-apply-on"
                className="input"
                value={newSale.applyOn}
                onChange={(e) => setNewSale({ ...newSale, applyOn: e.target.value })}
              >
                <option value="everything">All Products</option>
                <option value="product">Specific Products</option>
                <option value="category">Specific Categories</option>
                <option value="brand">Specific Brands</option>
              </select>
            </div>

            {newSale.applyOn === 'product' && (
              <fieldset style={{ maxHeight: '150px', overflowY: 'auto', border: '1px solid var(--color-border)', padding: '10px 12px', borderRadius: 'var(--radius-sm)', marginBottom: '16px' }}>
                <legend className="label" style={{ padding: '0 4px' }}>Select Products</legend>
                {products.map((p) => (
                  <label key={p._id} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', fontSize: '0.85rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={newSale.productIds.includes(p._id)}
                      onChange={(e) => {
                        if (e.target.checked) setNewSale({ ...newSale, productIds: [...newSale.productIds, p._id] });
                        else setNewSale({ ...newSale, productIds: newSale.productIds.filter((id) => id !== p._id) });
                      }}
                    />
                    {p.productName}
                  </label>
                ))}
              </fieldset>
            )}

            {newSale.applyOn === 'category' && (
              <fieldset style={{ maxHeight: '150px', overflowY: 'auto', border: '1px solid var(--color-border)', padding: '10px 12px', borderRadius: 'var(--radius-sm)', marginBottom: '16px' }}>
                <legend className="label" style={{ padding: '0 4px' }}>Select Categories</legend>
                {categories.map((c) => (
                  <label key={c._id} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', fontSize: '0.85rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={newSale.categoryIds.includes(c._id)}
                      onChange={(e) => {
                        if (e.target.checked) setNewSale({ ...newSale, categoryIds: [...newSale.categoryIds, c._id] });
                        else setNewSale({ ...newSale, categoryIds: newSale.categoryIds.filter((id) => id !== c._id) });
                      }}
                    />
                    {c.categoryName}
                  </label>
                ))}
              </fieldset>
            )}

            {newSale.applyOn === 'brand' && (
              <fieldset style={{ maxHeight: '150px', overflowY: 'auto', border: '1px solid var(--color-border)', padding: '10px 12px', borderRadius: 'var(--radius-sm)', marginBottom: '16px' }}>
                <legend className="label" style={{ padding: '0 4px' }}>Select Brands</legend>
                {brands.map((b) => (
                  <label key={b._id} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', fontSize: '0.85rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={newSale.brandIds.includes(b._id)}
                      onChange={(e) => {
                        if (e.target.checked) setNewSale({ ...newSale, brandIds: [...newSale.brandIds, b._id] });
                        else setNewSale({ ...newSale, brandIds: newSale.brandIds.filter((id) => id !== b._id) });
                      }}
                    />
                    {b.brandName}
                  </label>
                ))}
              </fieldset>
            )}

            <div className="admin-form-row" style={{ marginBottom: '8px' }}>
              <div className="input-group">
                <label htmlFor="sale-start" className="label">Start Date</label>
                <input
                  id="sale-start"
                  type="date"
                  className="input"
                  value={newSale.startDate}
                  onChange={(e) => setNewSale({ ...newSale, startDate: e.target.value })}
                />
              </div>
              <div className="input-group">
                <label htmlFor="sale-end" className="label">End Date</label>
                <input
                  id="sale-end"
                  type="date"
                  className="input"
                  value={newSale.endDate}
                  onChange={(e) => setNewSale({ ...newSale, endDate: e.target.value })}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Create Sale
            </button>
          </form>
        </div>
      </div>

      <Modal isOpen={Boolean(deleteConfirmId)} onClose={() => setDeleteConfirmId(null)} title="Delete Sale?" maxWidth="380px">
        <p style={{ fontSize: '0.9rem', color: 'var(--color-gray-600)', marginBottom: '22px' }}>
          This permanently removes the promotion from your store.
        </p>
        <div className="flex gap-sm">
          <button
            type="button"
            className="btn btn-danger flex-1"
            onClick={() => deleteConfirmId && void handleDelete(deleteConfirmId)}
          >
            Delete
          </button>
          <button type="button" className="btn btn-outline flex-1" onClick={() => setDeleteConfirmId(null)}>
            Cancel
          </button>
        </div>
      </Modal>

      <Modal isOpen={Boolean(endConfirmId)} onClose={() => setEndConfirmId(null)} title="End Sale Early?" maxWidth="380px">
        <p style={{ fontSize: '0.9rem', color: 'var(--color-gray-600)', marginBottom: '22px' }}>
          This deactivates the promotion immediately so storefront prices return to normal.
        </p>
        <div className="flex gap-sm">
          <button
            type="button"
            className="btn btn-primary flex-1"
            onClick={() => endConfirmId && void handleEndEarly(endConfirmId)}
          >
            End Sale
          </button>
          <button type="button" className="btn btn-outline flex-1" onClick={() => setEndConfirmId(null)}>
            Cancel
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default AdminSales;
