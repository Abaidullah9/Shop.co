import { useState, useEffect } from 'react';
import { Plus, Trash2 } from 'lucide-react';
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

  const handleDeleteCoupon = async (id: string) => {
    if (!window.confirm('Delete this coupon?')) return;
    try {
      await api.delete(`/coupons/${id}`);
      fetchCoupons();
    } catch (error) {
      console.error(error);
      toast.error('Failed to delete coupon');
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
        {/* Existing Coupons Table */}
        <div className="admin-table-wrapper" style={{ flex: 2, minWidth: '300px' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Type</th>
                <th>Value</th>
                <th>Usage</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((coupon) => (
                <tr key={coupon._id}>
                  <td>{coupon.couponCode}</td>
                  <td>{coupon.couponType}</td>
                  <td>{coupon.couponType === 'percentage' ? `${coupon.discount}%` : `$${coupon.discount}`}</td>
                  <td>{coupon.usedCount} / {coupon.usageLimit}</td>
                  <td>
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
                      style={{ 
                        padding: '4px 12px', 
                        borderRadius: '40px', 
                        fontSize: '0.875rem', 
                        backgroundColor: coupon.isActive ? '#d1fae5' : '#fee2e2', 
                        color: coupon.isActive ? '#10b981' : '#ef4444',
                        border: 'none',
                        cursor: 'pointer'
                      }}>
                      {coupon.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td>
                    <button className="btn btn-outline" style={{ padding: '8px', color: '#ef4444', borderColor: '#ef4444' }} onClick={() => handleDeleteCoupon(coupon._id)}>
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {coupons.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: 'var(--color-gray-500)' }}>
                    No coupons found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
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
    </div>
  );
};

export default AdminCoupons;
