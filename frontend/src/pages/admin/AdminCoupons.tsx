import { useState, useEffect, useCallback } from 'react';
import { Ticket, Plus, Trash2, Copy, Check, Edit3 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import type { Coupon } from '@shared/types';
import api from '../../services/api';
import Modal from '../../components/Modal';
import { copyToClipboard } from '../../utils/clipboard';

const AdminCoupons = () => {
  const navigate = useNavigate();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [newCoupon, setNewCoupon] = useState({
    couponCode: '',
    couponType: 'percentage',
    discount: '',
    minAmount: '0',
    startDate: '',
    expiryDate: '',
    usageLimit: '100',
  });

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [editDiscount, setEditDiscount] = useState('');

  const fetchCoupons = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await api.get('/coupons', { signal });
      setCoupons(res.data.data || []);
      setError('');
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'CanceledError') return;
      setError('Failed to load coupons.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void fetchCoupons(controller.signal);
    return () => controller.abort();
  }, [fetchCoupons]);

  const handleAddCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const discountVal = Number(newCoupon.discount);
      if (Number.isNaN(discountVal) || discountVal <= 0) {
        toast.error('Please enter a valid discount amount');
        return;
      }

      await api.post('/coupons', {
        ...newCoupon,
        discount: discountVal,
        minAmount: Number(newCoupon.minAmount),
        usageLimit: Number(newCoupon.usageLimit),
        startDate: newCoupon.startDate ? new Date(newCoupon.startDate).toISOString() : new Date().toISOString(),
        expiryDate: newCoupon.expiryDate
          ? new Date(newCoupon.expiryDate).toISOString()
          : new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString(),
      });
      toast.success('Coupon created');
      setNewCoupon({
        couponCode: '',
        couponType: 'percentage',
        discount: '',
        minAmount: '0',
        startDate: '',
        expiryDate: '',
        usageLimit: '100',
      });
      await fetchCoupons();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || 'Failed to add coupon');
    }
  };

  const handleDeleteCoupon = async (id: string) => {
    try {
      await api.delete(`/coupons/${id}`);
      setDeleteConfirmId(null);
      toast.success('Coupon deleted');
      await fetchCoupons();
    } catch {
      toast.error('Failed to delete coupon');
    }
  };

  const handleCopyCode = async (code: string) => {
    const ok = await copyToClipboard(code);
    if (ok) {
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
      toast.success('Code copied');
    }
  };

  const handleSaveEdit = async () => {
    if (!editingCoupon || !editDiscount) return;
    try {
      await api.put(`/coupons/${editingCoupon._id}`, { discount: Number(editDiscount) });
      toast.success('Coupon updated');
      setEditingCoupon(null);
      await fetchCoupons();
    } catch {
      toast.error('Failed to update coupon');
    }
  };

  return (
    <div className="admin-coupons">
      <div className="admin-page-header">
        <div className="flex items-center gap-md">
          <button type="button" className="btn-back hide-desktop" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <div>
            <h1 className="admin-page-title">Coupons</h1>
            <p className="admin-page-sub">Create promotional discount codes, usage limits, and validity windows.</p>
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="admin-alert-error">
          {error}
        </div>
      )}

      <div className="admin-split-layout">
        <div>
          {loading ? (
            <div className="grid gap-md" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }} aria-busy="true">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="skeleton" style={{ height: '144px', borderRadius: 'var(--radius-lg)' }} />
              ))}
            </div>
          ) : coupons.length === 0 ? (
            <div className="admin-card empty-state">
              <div className="empty-state-icon">
                <Ticket size={32} aria-hidden="true" />
              </div>
              <h3>No coupons yet</h3>
              <p>Create your first promotional code using the form.</p>
            </div>
          ) : (
            <div className="grid gap-md" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
              {coupons.map((coupon) => {
                const isExpired = Boolean(coupon.expiryDate && new Date(coupon.expiryDate) <= new Date());
                const isExpiringSoon = Boolean(
                  coupon.expiryDate &&
                    !isExpired &&
                    new Date(coupon.expiryDate) <= new Date(Date.now() + 7 * 86400000)
                );

                return (
                  <article key={coupon._id} className="admin-card flex flex-col gap-sm" style={{ padding: '20px' }}>
                    <div className="flex justify-between items-start gap-sm">
                      <div>
                        <div className="flex items-center gap-xs">
                          <h2 className="font-mono" style={{ fontSize: '1.05rem', margin: 0, fontWeight: 700, letterSpacing: '0.04em' }}>
                            {coupon.couponCode}
                          </h2>
                          <button
                            type="button"
                            className="admin-icon-btn"
                            style={{ width: '28px', height: '28px', border: 'none' }}
                            aria-label={`Copy coupon code ${coupon.couponCode}`}
                            onClick={() => void handleCopyCode(coupon.couponCode)}
                            title="Copy code"
                          >
                            {copiedCode === coupon.couponCode ? (
                              <Check size={13} color="#047857" aria-hidden="true" />
                            ) : (
                              <Copy size={13} aria-hidden="true" />
                            )}
                          </button>
                        </div>
                        <span style={{ fontSize: '0.8rem', color: 'var(--color-gray-500)', textTransform: 'capitalize' }}>
                          {coupon.couponType} discount
                        </span>
                        {isExpiringSoon && (
                          <span style={{ display: 'block', fontSize: '0.75rem', color: '#92400e', marginTop: '4px', fontWeight: 600 }}>
                            Expiring soon
                          </span>
                        )}
                        {isExpired && (
                          <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--color-danger)', marginTop: '4px', fontWeight: 600 }}>
                            Expired
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        className={`admin-pill tabular-nums ${coupon.isActive ? 'active' : 'inactive'}`}
                        onClick={() => {
                          setEditingCoupon(coupon);
                          setEditDiscount(String(coupon.discount));
                        }}
                        aria-label={`Edit discount value for ${coupon.couponCode}`}
                        title="Edit discount value"
                      >
                        {coupon.couponType === 'percentage' ? `${coupon.discount}%` : `$${coupon.discount}`}
                        <Edit3 size={11} aria-hidden="true" />
                      </button>
                    </div>

                    <div className="flex justify-between items-center" style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid var(--color-border)' }}>
                      <div className="tabular-nums" style={{ fontSize: '0.8rem', color: 'var(--color-gray-500)' }}>
                        <strong style={{ color: 'var(--color-ink)' }}>{coupon.usedCount}</strong> / {coupon.usageLimit} used · Min ${coupon.minAmount}
                      </div>
                      <div className="flex gap-xs">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await api.patch(`/coupons/${coupon._id}/status`, { status: !coupon.isActive });
                              setCoupons((prev) =>
                                prev.map((c) => (c._id === coupon._id ? { ...c, isActive: !c.isActive } : c))
                              );
                            } catch {
                              toast.error('Failed to update status');
                            }
                          }}
                          className="btn btn-outline btn-sm"
                          style={{ padding: '4px 10px', minHeight: '32px', fontSize: '0.78rem' }}
                        >
                          {coupon.isActive ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          className="admin-icon-btn danger"
                          aria-label={`Delete coupon ${coupon.couponCode}`}
                          onClick={() => setDeleteConfirmId(coupon._id)}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <div className="admin-card">
          <h2 className="admin-card-title">
            <Plus size={18} aria-hidden="true" /> New Coupon
          </h2>
          <form onSubmit={handleAddCoupon}>
            <div className="input-group">
              <label htmlFor="coupon-code" className="label">Code *</label>
              <input
                id="coupon-code"
                type="text"
                className="input font-mono"
                value={newCoupon.couponCode}
                onChange={(e) => setNewCoupon({ ...newCoupon, couponCode: e.target.value.toUpperCase() })}
                required
                placeholder="e.g. SUMMER20"
              />
            </div>

            <div className="admin-form-row">
              <div className="input-group">
                <label htmlFor="coupon-type" className="label">Type</label>
                <select
                  id="coupon-type"
                  className="input"
                  value={newCoupon.couponType}
                  onChange={(e) => setNewCoupon({ ...newCoupon, couponType: e.target.value })}
                >
                  <option value="percentage">Percentage</option>
                  <option value="fixed">Fixed Amount</option>
                </select>
              </div>
              <div className="input-group">
                <label htmlFor="coupon-value" className="label">Value *</label>
                <input
                  id="coupon-value"
                  type="number"
                  className="input"
                  min="0"
                  step="0.01"
                  value={newCoupon.discount}
                  onChange={(e) => setNewCoupon({ ...newCoupon, discount: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="coupon-min" className="label">Min Order Amount ($)</label>
              <input
                id="coupon-min"
                type="number"
                className="input"
                min="0"
                value={newCoupon.minAmount}
                onChange={(e) => setNewCoupon({ ...newCoupon, minAmount: e.target.value })}
              />
            </div>

            <div className="admin-form-row">
              <div className="input-group">
                <label htmlFor="coupon-start" className="label">Valid From</label>
                <input
                  id="coupon-start"
                  type="date"
                  className="input"
                  value={newCoupon.startDate}
                  onChange={(e) => setNewCoupon({ ...newCoupon, startDate: e.target.value })}
                />
              </div>
              <div className="input-group">
                <label htmlFor="coupon-expiry" className="label">Valid Until</label>
                <input
                  id="coupon-expiry"
                  type="date"
                  className="input"
                  value={newCoupon.expiryDate}
                  onChange={(e) => setNewCoupon({ ...newCoupon, expiryDate: e.target.value })}
                />
              </div>
            </div>

            <div className="input-group" style={{ marginBottom: '20px' }}>
              <label htmlFor="coupon-limit" className="label">Usage Limit</label>
              <input
                id="coupon-limit"
                type="number"
                className="input"
                min="1"
                value={newCoupon.usageLimit}
                onChange={(e) => setNewCoupon({ ...newCoupon, usageLimit: e.target.value })}
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Create Coupon
            </button>
          </form>
        </div>
      </div>

      <Modal
        isOpen={Boolean(deleteConfirmId)}
        onClose={() => setDeleteConfirmId(null)}
        title="Delete Coupon?"
        maxWidth="380px"
      >
        <p style={{ fontSize: '0.9rem', color: 'var(--color-gray-600)', marginBottom: '22px' }}>
          This permanently deletes the coupon code so customers can no longer redeem it.
        </p>
        <div className="flex gap-sm">
          <button
            type="button"
            className="btn btn-danger flex-1"
            onClick={() => deleteConfirmId && void handleDeleteCoupon(deleteConfirmId)}
          >
            Delete
          </button>
          <button type="button" className="btn btn-outline flex-1" onClick={() => setDeleteConfirmId(null)}>
            Cancel
          </button>
        </div>
      </Modal>

      <Modal
        isOpen={Boolean(editingCoupon)}
        onClose={() => setEditingCoupon(null)}
        title="Edit Discount Value"
        maxWidth="380px"
      >
        {editingCoupon && (
          <>
            <p style={{ fontSize: '0.875rem', color: 'var(--color-gray-500)', marginBottom: '14px' }}>
              Updating value for <strong className="font-mono">{editingCoupon.couponCode}</strong>
            </p>
            <div className="input-group" style={{ marginBottom: '20px' }}>
              <label htmlFor="coupon-edit-discount" className="label">
                New {editingCoupon.couponType === 'percentage' ? 'Percentage (%)' : 'Amount ($)'}
              </label>
              <input
                id="coupon-edit-discount"
                type="number"
                className="input"
                value={editDiscount}
                onChange={(e) => setEditDiscount(e.target.value)}
              />
            </div>
            <div className="flex gap-sm">
              <button type="button" className="btn btn-primary flex-1" onClick={() => void handleSaveEdit()}>
                Save
              </button>
              <button type="button" className="btn btn-outline flex-1" onClick={() => setEditingCoupon(null)}>
                Cancel
              </button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
};

export default AdminCoupons;
