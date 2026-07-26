import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Percent } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const AdminSales = () => {
  const [sales, setSales] = useState<any[]>([]);
  const navigate = useNavigate();
  const [error, setError] = useState('');

  const [newSale, setNewSale] = useState<{
    saleName: string;
    saleDescription: string;
    discountType: string;
    discountValue: string;
    applyOn: string;
    startDate: string;
    endDate: string;
    productIds: string[];
    categoryIds: string[];
    brandIds: string[];
  }>({
    saleName: '',
    saleDescription: '',
    discountType: 'percentage',
    discountValue: '',
    applyOn: 'everything',
    startDate: '',
    endDate: '',
    productIds: [],
    categoryIds: [],
    brandIds: []
  });

  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const fetchSales = async () => {
    try {
      const [res, prodRes, catRes, brandRes] = await Promise.all([
        api.get('/sales'),
        api.get('/products?limit=1000'),
        api.get('/categories'),
        api.get('/brands')
      ]);
      setSales(res.data.data || []);
      setProducts(prodRes.data.data.products || []);
      setCategories(catRes.data.data || []);
      setBrands(brandRes.data.data || []);
      setError('');
    } catch (err) {
      console.error(err);
      setError('Failed to load data.');
    }
  };

  useEffect(() => {
    fetchSales();
  }, []);

  const handleAddSale = async (e: React.FormEvent) => {
    e.preventDefault();
    const discountVal = Number(newSale.discountValue);
    if (isNaN(discountVal) || discountVal <= 0) {
      toast.error('Please enter a valid discount');
      return;
    }

    try {
      await api.post('/sales', {
        ...newSale,
        discountValue: discountVal,
        startDate: newSale.startDate ? new Date(newSale.startDate).toISOString() : new Date().toISOString(),
        endDate: newSale.endDate ? new Date(newSale.endDate).toISOString() : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
      });
      toast.success('Sale created!');
      setNewSale({ saleName: '', saleDescription: '', discountType: 'percentage', discountValue: '', applyOn: 'everything', startDate: '', endDate: '', productIds: [], categoryIds: [], brandIds: [] });
      fetchSales();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create sale');
    }
  };

  const handleToggleStatus = async (id: string, current: boolean) => {
    try {
      await api.patch(`/sales/${id}/status`, { status: !current });
      fetchSales();
    } catch (err) {
      console.error(err);
      toast.error('Failed to update sale status');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this sale?')) return;
    try {
      await api.delete(`/sales/${id}`);
      fetchSales();
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete sale');
    }
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString();

  return (
    <div className="admin-sales" style={{ position: 'relative' }}>
      <div className="flex justify-between items-center" style={{ marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div className="flex items-center gap-md">
          <button className="btn-back hide-desktop" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Sales & Promotions</h1>
        </div>
      </div>
      {error && <div style={{ padding: '16px', backgroundColor: '#fee2e2', color: '#ef4444', borderRadius: '8px', marginBottom: '24px' }}>{error}</div>}

      <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {/* Sales List */}
        <div className="admin-table-wrapper" style={{ flex: 2, minWidth: '300px' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Discount</th>
                <th>Apply On</th>
                <th>Period</th>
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
                    <td>{s.saleName}</td>
                    <td>
                      {s.discountType === 'percentage' ? `${s.discountValue}%` : `$${s.discountValue}`}
                    </td>
                    <td>{s.applyOn}</td>
                    <td>
                      {formatDate(s.startDate)} — {formatDate(s.endDate)}
                      <br/>
                      {isScheduled && <span style={{ color: '#d97706', fontSize: '0.75rem' }}>(Scheduled)</span>}
                      {isExpired && <span style={{ color: '#ef4444', fontSize: '0.75rem' }}>(Expired)</span>}
                    </td>
                    <td>
                      <button
                        onClick={() => handleToggleStatus(s._id, s.isActive)}
                        style={{
                          padding: '4px 12px', borderRadius: '40px', fontSize: '0.875rem',
                          backgroundColor: s.isActive ? '#d1fae5' : '#fee2e2',
                          color: s.isActive ? '#10b981' : '#ef4444',
                          border: 'none', cursor: 'pointer'
                        }}>
                        {s.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td>
                      <button className="btn btn-outline" style={{ padding: '8px', color: '#ef4444', borderColor: '#ef4444' }} onClick={() => handleDelete(s._id)}>
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {sales.length === 0 && (
                <tr><td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: 'var(--color-gray-500)' }}>No sales found. Create one!</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Add Sale Form */}
        <div style={{ flex: 1, backgroundColor: 'var(--color-white)', padding: '24px', borderRadius: '12px', border: '1px solid var(--color-gray-100)' }}>
          <h3 style={{ marginBottom: '16px' }}><Plus size={20} style={{ verticalAlign: 'middle' }} /> New Sale</h3>
          <form onSubmit={handleAddSale}>
            <div className="input-group">
              <label className="label">Sale Name *</label>
              <input type="text" className="input" value={newSale.saleName} onChange={e => setNewSale({...newSale, saleName: e.target.value})} required />
            </div>
            <div className="input-group">
              <label className="label">Description</label>
              <input type="text" className="input" value={newSale.saleDescription} onChange={e => setNewSale({...newSale, saleDescription: e.target.value})} />
            </div>
            <div className="flex gap-sm" style={{ marginBottom: '12px' }}>
              <div className="input-group" style={{ flex: 1 }}>
                <label className="label">Discount Type</label>
                <select className="input" value={newSale.discountType} onChange={e => setNewSale({...newSale, discountType: e.target.value})}>
                  <option value="percentage"><Percent size={14} /> Percentage</option>
                  <option value="fixed">Fixed ($)</option>
                </select>
              </div>
              <div className="input-group" style={{ flex: 1 }}>
                <label className="label">Value *</label>
                <input type="number" className="input" min="0" step="0.01" value={newSale.discountValue} onChange={e => setNewSale({...newSale, discountValue: e.target.value})} required />
              </div>
            </div>
            <div className="input-group">
              <label className="label">Apply To</label>
              <select className="input" value={newSale.applyOn} onChange={e => setNewSale({...newSale, applyOn: e.target.value})}>
                <option value="everything">All Products</option>
                <option value="product">Specific Products</option>
                <option value="category">Category</option>
                <option value="brand">Brand</option>
              </select>
            </div>
            
            {newSale.applyOn === 'product' && (
              <div className="input-group" style={{ maxHeight: '150px', overflowY: 'auto', border: '1px solid var(--color-gray-200)', padding: '8px', borderRadius: '8px', marginBottom: '16px' }}>
                <label className="label" style={{ marginBottom: '8px' }}>Select Products</label>
                {products.map(p => (
                  <label key={p._id} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', fontSize: '0.875rem' }}>
                    <input type="checkbox" checked={newSale.productIds.includes(p._id)} onChange={(e) => {
                      if (e.target.checked) setNewSale({ ...newSale, productIds: [...newSale.productIds, p._id] });
                      else setNewSale({ ...newSale, productIds: newSale.productIds.filter(id => id !== p._id) });
                    }} />
                    {p.productName}
                  </label>
                ))}
              </div>
            )}

            {newSale.applyOn === 'category' && (
              <div className="input-group" style={{ maxHeight: '150px', overflowY: 'auto', border: '1px solid var(--color-gray-200)', padding: '8px', borderRadius: '8px', marginBottom: '16px' }}>
                <label className="label" style={{ marginBottom: '8px' }}>Select Categories</label>
                {categories.map(c => (
                  <label key={c._id} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', fontSize: '0.875rem' }}>
                    <input type="checkbox" checked={newSale.categoryIds.includes(c._id)} onChange={(e) => {
                      if (e.target.checked) setNewSale({ ...newSale, categoryIds: [...newSale.categoryIds, c._id] });
                      else setNewSale({ ...newSale, categoryIds: newSale.categoryIds.filter(id => id !== c._id) });
                    }} />
                    {c.categoryName}
                  </label>
                ))}
              </div>
            )}

            {newSale.applyOn === 'brand' && (
              <div className="input-group" style={{ maxHeight: '150px', overflowY: 'auto', border: '1px solid var(--color-gray-200)', padding: '8px', borderRadius: '8px', marginBottom: '16px' }}>
                <label className="label" style={{ marginBottom: '8px' }}>Select Brands</label>
                {brands.map(b => (
                  <label key={b._id} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', fontSize: '0.875rem' }}>
                    <input type="checkbox" checked={newSale.brandIds.includes(b._id)} onChange={(e) => {
                      if (e.target.checked) setNewSale({ ...newSale, brandIds: [...newSale.brandIds, b._id] });
                      else setNewSale({ ...newSale, brandIds: newSale.brandIds.filter(id => id !== b._id) });
                    }} />
                    {b.brandName}
                  </label>
                ))}
              </div>
            )}
            <div className="flex gap-sm" style={{ marginBottom: '24px' }}>
              <div className="input-group" style={{ flex: 1 }}>
                <label className="label">Start Date</label>
                <input type="date" className="input" value={newSale.startDate} onChange={e => setNewSale({...newSale, startDate: e.target.value})} />
              </div>
              <div className="input-group" style={{ flex: 1 }}>
                <label className="label">End Date</label>
                <input type="date" className="input" value={newSale.endDate} onChange={e => setNewSale({...newSale, endDate: e.target.value})} />
              </div>
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Create Sale</button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdminSales;
