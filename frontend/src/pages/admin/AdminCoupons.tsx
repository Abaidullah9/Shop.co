import { useState, useEffect } from 'react';
import { Ticket, Plus, Trash2, Copy, Check, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const AdminCoupons = () => {
  const navigate = useNavigate();
  const [coupons, setCoupons] = useState<any[]>([]);
  const [error, setError] = useState('');

  const [newCoupon, setNewCoupon] = useState({
    couponCode: '',
    couponType: 'percentage',
    discount: '',
    minAmount: '0',
    startDate: '',
    expiryDate: '',
    usageLimit: '100'
  });

  const fetchCoupons = async () => {
    try {
      const res = await api.get('/coupons');
      setCoupons(res.data.data || []);
      setError('');
    } catch (err) {
      console.error(err);
      setError('Failed to load coupons.');
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const handleAddCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const discountVal = Number(newCoupon.discount);
      if (isNaN(discountVal) || discountVal <= 0) {
          toast.error('Please enter a valid discount amount');
          return;
      }
      
      await api.post('/coupons', {
        ...newCoupon,
        discount: discountVal,
        minAmount: Number(newCoupon.minAmount),
        usageLimit: Number(newCoupon.usageLimit),
        startDate: newCoupon.startDate ? new Date(newCoupon.startDate).toISOString() : new Date().toISOString(),
        expiryDate: newCoupon.expiryDate ? new Date(newCoupon.expiryDate).toISOString() : new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString()
      });
      toast.success('Coupon added successfully');
      setNewCoupon({ couponCode: '', couponType: 'percentage', discount: '', minAmount: '0', startDate: '', expiryDate: '', usageLimit: '100' });
      fetchCoupons();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to add coupon');
    }
  };

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [editingCoupon, setEditingCoupon] = useState<any>(null);
  const [editDiscount, setEditDiscount] = useState('');

  const handleDeleteCoupon = async (id: string) => {
    try {
      await api.delete(`/coupons/${id}`);
      setDeleteConfirmId(null);
      fetchCoupons();
    } catch (error) {
      console.error(error);
      toast.error('Failed to delete coupon');
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
    toast.success('Code copied!');
  };

  const handleSaveEdit = async () => {
    if (!editingCoupon || !editDiscount) return;
    try {
      await api.put(`/coupons/${editingCoupon._id}`, { discount: Number(editDiscount) });
      toast.success('Coupon updated');
      setEditingCoupon(null);
      fetchCoupons();
    } catch {
      toast.error('Failed to update coupon');
    }
  };

  return (
    <div className="admin-coupons" style={{ position: 'relative' }}>
      <div className="flex justify-between items-center" style={{ marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div className="flex items-center gap-md">
          <button className="btn-back" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Coupon Manager</h1>
        </div>
      </div>
      
      {error && <div style={{ padding: '16px', backgroundColor: '#fee2e2', color: '#ef4444', borderRadius: '8px', marginBottom: '24px' }}>{error}</div>}

      <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {/* Existing Coupons */}
        <div style={{ flex: 2 }}>
          <div className="grid gap-md" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
            {coupons.map((coupon) => (
              <div key={coupon._id} style={{ 
                background: '#fff', 
                borderRadius: '16px', 
                padding: '20px', 
                border: '1px solid #e5e7eb',
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}>
                <div className="flex justify-between items-start">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <h3 style={{ fontSize: '1.25rem', margin: 0, fontWeight: 800, color: '#111827', letterSpacing: '0.05em' }}>{coupon.couponCode}</h3>
                      <button
                        onClick={() => handleCopyCode(coupon.couponCode)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', color: '#9ca3af' }}
                        title="Copy coupon code"
                      >
                        {copiedCode === coupon.couponCode ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                      </button>
                    </div>
                    <span style={{ fontSize: '0.85rem', color: 'var(--color-gray-500)', textTransform: 'capitalize' }}>{coupon.couponType} Discount</span>
                    {coupon.expiryDate && new Date(coupon.expiryDate) <= new Date(Date.now() + 7 * 86400000) && new Date(coupon.expiryDate) > new Date() && (
                      <span style={{ display: 'block', fontSize: '0.75rem', color: '#d97706', marginTop: '4px' }}>⏳ Expiring soon</span>
                    )}
                    {coupon.expiryDate && new Date(coupon.expiryDate) <= new Date() && (
                      <span style={{ display: 'block', fontSize: '0.75rem', color: '#dc2626', marginTop: '4px' }}>⏰ Expired</span>
                    )}
                  </div>
                  <div style={{ 
                    padding: '6px 12px', 
                    borderRadius: '8px', 
                    background: coupon.isActive ? '#dcfce7' : '#fee2e2',
                    color: coupon.isActive ? '#16a34a' : '#ef4444',
                    fontWeight: 600,
                    fontSize: '0.875rem',
                    cursor: 'pointer'
                  }}
                    onClick={() => { setEditingCoupon(coupon); setEditDiscount(String(coupon.discount)); }}
                    title="Click to edit discount value"
                  >
                    {coupon.couponType === 'percentage' ? `${coupon.discount}%` : `$${coupon.discount}`}
                  </div>
                </div>

                <div className="flex justify-between items-center" style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid #f3f4f6' }}>
                  <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                    <strong style={{ color: '#374151' }}>{coupon.usedCount}</strong> / {coupon.usageLimit} used
                    <span style={{ marginLeft: '8px' }}>Min: ${coupon.minAmount}</span>
                  </div>
                  <div className="flex gap-sm">
                    <button 
                      onClick={async () => {
                        try {
                          await api.patch(`/coupons/${coupon._id}/status`, { status: !coupon.isActive });
                          setCoupons(coupons.map(c => c._id === coupon._id ? { ...c, isActive: !coupon.isActive } : c));
                        } catch (error) {
                          console.error(error);
                          toast.error('Failed to update status');
                        }
                      }}
                      className="btn btn-outline btn-sm"
                      style={{ padding: '6px 12px', fontSize: '0.85rem' }}>
                      {coupon.isActive ? 'Disable' : 'Enable'}
                    </button>
                    <button 
                      className="btn btn-outline btn-sm" 
                      style={{ padding: '6px 12px', color: '#ef4444', borderColor: '#fee2e2', background: '#fef2f2' }} 
                      onClick={() => setDeleteConfirmId(coupon._id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {coupons.length === 0 && (
              <div style={{ padding: '40px 20px', textAlign: 'center', background: '#fff', borderRadius: '16px', border: '1px solid #e5e7eb', gridColumn: '1 / -1' }}>
                <Ticket size={48} style={{ margin: '0 auto 16px', color: '#d1d5db' }} />
                <h3 style={{ fontSize: '1.25rem', margin: '0 0 8px' }}>No coupons yet</h3>
                <p style={{ color: '#6b7280', margin: 0 }}>Create your first discount code using the form.</p>
              </div>
            )}
          </div>
        </div>

        {/* Add New Coupon Form */}
        <div style={{ flex: 1, backgroundColor: 'var(--color-white)', padding: '24px', borderRadius: '12px', border: '1px solid var(--color-gray-100)' }}>
          <h3 style={{ marginBottom: '16px' }}><Plus size={20} style={{ verticalAlign: 'middle' }}/> Add Coupon</h3>
          <form onSubmit={handleAddCoupon}>
            <div className="input-group" style={{ marginBottom: '12px' }}>
              <label className="label">Code *</label>
              <input type="text" className="input" value={newCoupon.couponCode} onChange={e => setNewCoupon({...newCoupon, couponCode: e.target.value.toUpperCase()})} required placeholder="e.g. SUMMER50" />
            </div>
            
            <div className="flex gap-sm" style={{ marginBottom: '12px' }}>
              <div className="input-group" style={{ flex: 1 }}>
                <label className="label">Type</label>
                <select className="input" value={newCoupon.couponType} onChange={e => setNewCoupon({...newCoupon, couponType: e.target.value})}>
                  <option value="percentage">Percentage</option>
                  <option value="fixed">Fixed Amount</option>
                </select>
              </div>
              <div className="input-group" style={{ flex: 1 }}>
                <label className="label">Value *</label>
                <input type="number" className="input" value={newCoupon.discount} onChange={e => setNewCoupon({...newCoupon, discount: e.target.value})} required />
              </div>
            </div>

            <div className="input-group" style={{ marginBottom: '12px' }}>
              <label className="label">Min Order Amount</label>
              <input type="number" className="input" min="0" value={newCoupon.minAmount} onChange={e => setNewCoupon({...newCoupon, minAmount: e.target.value})} />
            </div>

            <div className="flex gap-sm" style={{ marginBottom: '12px' }}>
              <div className="input-group" style={{ flex: 1 }}>
                <label className="label">Valid From</label>
                <input type="date" className="input" value={newCoupon.startDate} onChange={e => setNewCoupon({...newCoupon, startDate: e.target.value})} />
              </div>
              <div className="input-group" style={{ flex: 1 }}>
                <label className="label">Valid Until</label>
                <input type="date" className="input" value={newCoupon.expiryDate} onChange={e => setNewCoupon({...newCoupon, expiryDate: e.target.value})} />
              </div>
            </div>

            <div className="input-group" style={{ marginBottom: '24px' }}>
              <label className="label">Usage Limit</label>
              <input type="number" className="input" min="1" value={newCoupon.usageLimit} onChange={e => setNewCoupon({...newCoupon, usageLimit: e.target.value})} />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Create Coupon</button>
          </form>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div style={{
            backgroundColor: 'var(--color-white)', padding: '24px', borderRadius: '16px',
            width: '100%', maxWidth: '380px', margin: '16px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <AlertTriangle size={20} color="#dc2626" />
              </div>
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Delete Coupon?</h3>
            </div>
            <p style={{ fontSize: '0.9rem', color: '#6b7280', marginBottom: '24px' }}>
              This will permanently delete this coupon code. Customers will no longer be able to use it.
            </p>
            <div className="flex gap-sm">
              <button className="btn btn-primary" style={{ flex: 1, background: '#dc2626' }} onClick={() => handleDeleteCoupon(deleteConfirmId)}>Delete</button>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setDeleteConfirmId(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Discount Modal */}
      {editingCoupon && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div style={{
            backgroundColor: 'var(--color-white)', padding: '24px', borderRadius: '16px',
            width: '100%', maxWidth: '380px', margin: '16px'
          }}>
            <h3 style={{ marginBottom: '16px' }}>Edit Discount Value</h3>
            <p style={{ fontSize: '0.9rem', color: '#6b7280', marginBottom: '12px' }}>
              Updating discount for <strong>{editingCoupon.couponCode}</strong>
            </p>
            <div className="input-group" style={{ marginBottom: '24px' }}>
              <label className="label">New {editingCoupon.couponType === 'percentage' ? 'Percentage' : 'Amount'}</label>
              <input type="number" className="input" value={editDiscount} onChange={e => setEditDiscount(e.target.value)} />
            </div>
            <div className="flex gap-sm">
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleSaveEdit}>Save</button>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setEditingCoupon(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCoupons;
