import { useState, useEffect } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const AdminAttributes = () => {
  const [activeTab, setActiveTab] = useState<'categories' | 'brands' | 'colors' | 'sizes'>('categories');
  const [items, setItems] = useState<any[]>([]);
  const [newItem, setNewItem] = useState('');
  const [categoryImage, setCategoryImage] = useState('');
  const [hexCode, setHexCode] = useState('#000000');
  const [error, setError] = useState('');

  const fetchItems = async () => {
    try {
      const res = await api.get(`/${activeTab}`);
      setItems(res.data.data || []);
      setError('');
    } catch (err) {
      console.error(err);
      setError(`Failed to fetch ${activeTab}`);
    }
  };

  useEffect(() => {
    fetchItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem) return;

    let payload = {};
    if (activeTab === 'categories') payload = { categoryName: newItem, categoryImage: categoryImage || "https://placehold.co/100" };
    if (activeTab === 'brands') payload = { brandName: newItem };
    if (activeTab === 'colors') payload = { productColorName: newItem, hexCode: hexCode };
    if (activeTab === 'sizes') payload = { sizeName: newItem };

    try {
      await api.post(`/${activeTab}`, payload);
      setNewItem('');
      setCategoryImage('');
      setHexCode('#000000');
      fetchItems();
    } catch (err) {
      console.error(err);
      toast.error(`Failed to add ${activeTab}`);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this item?')) return;
    try {
      await api.delete(`/${activeTab}/${id}`);
      fetchItems();
    } catch (err) {
      console.error(err);
      toast.error(`Failed to delete ${activeTab}`);
    }
  };

  return (
    <div className="admin-attributes">
      <h1 style={{ fontSize: '1.5rem', marginBottom: '24px' }}>Store Attributes</h1>
      {error && <div style={{ padding: '16px', backgroundColor: '#fee2e2', color: '#ef4444', borderRadius: '8px', marginBottom: '24px' }}>{error}</div>}

      <div className="tabs flex gap-sm" style={{ marginBottom: '24px' }}>
        {['categories', 'brands', 'colors', 'sizes'].map(tab => (
          <button 
            key={tab}
            className={`btn ${activeTab === tab ? 'btn-primary' : 'btn-outline'}`}
            style={{ textTransform: 'capitalize' }}
            onClick={() => setActiveTab(tab as any)}
          >
            {tab}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
        {/* List */}
        <div style={{ flex: 2, backgroundColor: 'var(--color-white)', borderRadius: '12px', border: '1px solid var(--color-gray-100)', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead style={{ backgroundColor: 'var(--color-gray-50)', borderBottom: '1px solid var(--color-gray-100)' }}>
              <tr>
                <th style={{ padding: '16px', textTransform: 'capitalize' }}>{activeTab.slice(0, -1)} Name</th>
                <th style={{ padding: '16px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item._id} style={{ borderBottom: '1px solid var(--color-gray-100)' }}>
                  <td style={{ padding: '16px', fontWeight: 500 }}>
                    {item.categoryName || item.brandName || item.productColorName || item.sizeName}
                  </td>
                  <td style={{ padding: '16px', textAlign: 'right' }}>
                    <button className="btn btn-outline" style={{ padding: '8px', color: '#ef4444', borderColor: '#ef4444' }} onClick={() => handleDelete(item._id)}>
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={2} style={{ padding: '32px', textAlign: 'center', color: 'var(--color-gray-500)' }}>
                    No {activeTab} found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Form */}
        <div style={{ flex: 1, backgroundColor: 'var(--color-white)', padding: '24px', borderRadius: '12px', border: '1px solid var(--color-gray-100)' }}>
          <h3 style={{ marginBottom: '16px', textTransform: 'capitalize' }}><Plus size={20} style={{ verticalAlign: 'middle' }}/> Add {activeTab.slice(0, -1)}</h3>
          <form onSubmit={handleAdd}>
            <div className="input-group" style={{ marginBottom: '24px' }}>
              <label className="label">Name *</label>
              <input type="text" className="input" value={newItem} onChange={e => setNewItem(e.target.value)} required />
            </div>

            {activeTab === 'categories' && (
              <div className="input-group" style={{ marginBottom: '24px' }}>
                <label className="label">Image URL</label>
                <input type="text" className="input" value={categoryImage} onChange={e => setCategoryImage(e.target.value)} placeholder="https://example.com/image.jpg" />
              </div>
            )}

            {activeTab === 'colors' && (
              <div className="input-group" style={{ marginBottom: '24px' }}>
                <label className="label">Color Hex Code</label>
                <input type="color" style={{ width: '100%', height: '40px', padding: 0, border: 'none' }} value={hexCode} onChange={e => setHexCode(e.target.value)} />
              </div>
            )}
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Save</button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdminAttributes;
