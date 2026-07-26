import { useState, useEffect } from 'react';
import { Plus, Trash2, Edit, X, Save } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const AdminAttributes = () => {
  const [activeTab, setActiveTab] = useState<'categories' | 'brands' | 'colors' | 'sizes'>('categories');
  const [items, setItems] = useState<any[]>([]);
  const [newItem, setNewItem] = useState('');
  const [categoryImage, setCategoryImage] = useState('');
  const [hexCode, setHexCode] = useState('#000000');
  const [error, setError] = useState('');
  const navigate = useNavigate();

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

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [editName, setEditName] = useState('');
  const [editHex, setEditHex] = useState('#000000');

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/${activeTab}/${id}`);
      setDeleteConfirmId(null);
      fetchItems();
    } catch (err) {
      console.error(err);
      toast.error(`Failed to delete ${activeTab}`);
    }
  };

  const openEdit = (item: any) => {
    setEditingItem(item);
    setEditName(item.categoryName || item.brandName || item.productColorName || item.sizeName || '');
    setEditHex(item.hexCode || '#000000');
  };

  const handleSaveEdit = async () => {
    if (!editingItem || !editName.trim()) return;
    try {
      const payload: Record<string, string> = { name: editName };
      if (activeTab === 'colors') payload.hexCode = editHex;
      if (activeTab === 'categories') payload.categoryImage = editingItem.categoryImage;
      
      // Use appropriate field name based on type
      let updatePayload = {};
      if (activeTab === 'categories') updatePayload = { categoryName: editName };
      if (activeTab === 'brands') updatePayload = { brandName: editName };
      if (activeTab === 'colors') updatePayload = { productColorName: editName, hexCode: editHex };
      if (activeTab === 'sizes') updatePayload = { sizeName: editName };

      await api.put(`/${activeTab}/${editingItem._id}`, updatePayload);
      toast.success(`${activeTab.slice(0, -1)} updated`);
      setEditingItem(null);
      fetchItems();
    } catch {
      toast.error(`Failed to update ${activeTab}`);
    }
  };

  return (
    <div className="admin-attributes" style={{ position: 'relative' }}>
      <div className="flex justify-between items-center" style={{ marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div className="flex items-center gap-md">
          <button className="btn-back hide-desktop" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Store Attributes</h1>
        </div>
      </div>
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
        <div className="admin-table-wrapper" style={{ flex: 2 }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>{activeTab.slice(0, -1)} Name</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item._id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      {activeTab === 'colors' && item.hexCode && (
                        <div style={{ width: '24px', height: '24px', borderRadius: '50%', backgroundColor: item.hexCode, border: '1px solid #e5e7eb', flexShrink: 0 }} />
                      )}
                      {activeTab === 'categories' && item.categoryImage && (
                        <img src={item.categoryImage} alt="" style={{ width: '32px', height: '32px', borderRadius: '6px', objectFit: 'cover' }} />
                      )}
                      <span>{item.categoryName || item.brandName || item.productColorName || item.sizeName}</span>
                      {item.totalProducts !== undefined && (
                        <span style={{ fontSize: '0.8rem', color: '#9ca3af', marginLeft: 'auto' }}>{item.totalProducts} products</span>
                      )}
                    </div>
                  </td>
                  <td>
                    <button className="btn btn-outline" style={{ padding: '8px', marginRight: '6px' }} onClick={() => openEdit(item)}>
                      <Edit size={16} />
                    </button>
                    <button className="btn btn-outline" style={{ padding: '8px', color: '#ef4444', borderColor: '#ef4444' }} onClick={() => setDeleteConfirmId(item._id)}>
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
            <h3 style={{ marginBottom: '12px' }}>Delete this {activeTab.slice(0, -1)}?</h3>
            <p style={{ fontSize: '0.9rem', color: '#6b7280', marginBottom: '24px' }}>This cannot be undone.</p>
            <div className="flex gap-sm">
              <button className="btn btn-primary" style={{ flex: 1, background: '#dc2626' }} onClick={() => handleDelete(deleteConfirmId)}>Delete</button>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setDeleteConfirmId(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingItem && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div style={{
            backgroundColor: 'var(--color-white)', padding: '24px', borderRadius: '16px',
            width: '100%', maxWidth: '400px', margin: '16px'
          }}>
            <div className="flex justify-between items-center" style={{ marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', textTransform: 'capitalize' }}>Edit {activeTab.slice(0, -1)}</h3>
              <button onClick={() => setEditingItem(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <div className="input-group" style={{ marginBottom: '16px' }}>
              <label className="label">Name</label>
              <input type="text" className="input" value={editName} onChange={e => setEditName(e.target.value)} />
            </div>
            {activeTab === 'colors' && (
              <div className="input-group" style={{ marginBottom: '16px' }}>
                <label className="label">Color</label>
                <input type="color" style={{ width: '100%', height: '40px', padding: 0, border: 'none' }} value={editHex} onChange={e => setEditHex(e.target.value)} />
              </div>
            )}
            <div className="flex gap-sm">
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleSaveEdit}>
                <Save size={16} /> Save
              </button>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setEditingItem(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminAttributes;
