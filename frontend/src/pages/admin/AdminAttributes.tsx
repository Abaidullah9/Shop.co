import { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, Edit, Save } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../../services/api';
import Modal from '../../components/Modal';

type AttributeTab = 'categories' | 'brands' | 'colors' | 'sizes';

const SINGULAR_LABELS: Record<AttributeTab, string> = {
  categories: 'Category',
  brands: 'Brand',
  colors: 'Color',
  sizes: 'Size',
};

interface AttributeItem {
  _id: string;
  categoryName?: string;
  categoryImage?: string;
  brandName?: string;
  productColorName?: string;
  hexCode?: string;
  sizeName?: string;
  totalProducts?: number;
}

const AdminAttributes = () => {
  const [activeTab, setActiveTab] = useState<AttributeTab>('categories');
  const [items, setItems] = useState<AttributeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newItem, setNewItem] = useState('');
  const [categoryImage, setCategoryImage] = useState('');
  const [hexCode, setHexCode] = useState('#0b0b0c');
  const [error, setError] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<AttributeItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editHex, setEditHex] = useState('#0b0b0c');
  const navigate = useNavigate();

  const singularLabel = SINGULAR_LABELS[activeTab];

  const fetchItems = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setItems([]);
      try {
        const res = await api.get(`/${activeTab}`, { signal });
        setItems(res.data.data || []);
        setError('');
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'CanceledError') return;
        setError(`Failed to fetch ${activeTab}`);
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [activeTab]
  );

  useEffect(() => {
    const controller = new AbortController();
    void fetchItems(controller.signal);
    return () => controller.abort();
  }, [fetchItems]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.trim()) return;

    let payload: Record<string, string> = {};
    if (activeTab === 'categories') {
      payload = {
        categoryName: newItem.trim(),
        ...(categoryImage.trim() ? { categoryImage: categoryImage.trim() } : {}),
      };
    } else if (activeTab === 'brands') {
      payload = { brandName: newItem.trim() };
    } else if (activeTab === 'colors') {
      payload = { productColorName: newItem.trim(), hexCode };
    } else if (activeTab === 'sizes') {
      payload = { sizeName: newItem.trim() };
    }

    try {
      await api.post(`/${activeTab}`, payload);
      setNewItem('');
      setCategoryImage('');
      setHexCode('#0b0b0c');
      toast.success(`${singularLabel} added`);
      await fetchItems();
    } catch {
      toast.error(`Failed to add ${singularLabel.toLowerCase()}`);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/${activeTab}/${id}`);
      setDeleteConfirmId(null);
      toast.success(`${singularLabel} deleted`);
      await fetchItems();
    } catch {
      toast.error(`Failed to delete ${singularLabel.toLowerCase()}`);
    }
  };

  const openEdit = (item: AttributeItem) => {
    setEditingItem(item);
    setEditName(item.categoryName || item.brandName || item.productColorName || item.sizeName || '');
    setEditHex(item.hexCode || '#0b0b0c');
  };

  const handleSaveEdit = async () => {
    if (!editingItem || !editName.trim()) return;
    try {
      let updatePayload: Record<string, string> = {};
      if (activeTab === 'categories') updatePayload = { categoryName: editName.trim() };
      else if (activeTab === 'brands') updatePayload = { brandName: editName.trim() };
      else if (activeTab === 'colors') updatePayload = { productColorName: editName.trim(), hexCode: editHex };
      else if (activeTab === 'sizes') updatePayload = { sizeName: editName.trim() };

      await api.put(`/${activeTab}/${editingItem._id}`, updatePayload);
      toast.success(`${singularLabel} updated`);
      setEditingItem(null);
      await fetchItems();
    } catch {
      toast.error(`Failed to update ${singularLabel.toLowerCase()}`);
    }
  };

  return (
    <div className="admin-attributes">
      <div className="admin-page-header">
        <div className="flex items-center gap-md">
          <button type="button" className="btn-back hide-desktop" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <div>
            <h1 className="admin-page-title">Store Attributes</h1>
            <p className="admin-page-sub">Manage categories, brands, color swatches, and size scales.</p>
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="admin-alert-error">
          {error}
        </div>
      )}

      <div className="flex gap-sm flex-wrap" role="tablist" aria-label="Attribute types" style={{ marginBottom: '20px' }}>
        {(['categories', 'brands', 'colors', 'sizes'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            className={`btn btn-sm ${activeTab === tab ? 'btn-primary' : 'btn-outline'}`}
            style={{ textTransform: 'capitalize' }}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="admin-split-layout">
        <div className="admin-table-wrapper">
          {loading ? (
            <div style={{ padding: '20px' }} className="flex flex-col gap-sm" aria-busy="true" aria-label={`Loading ${activeTab}`}>
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="skeleton" style={{ height: '44px' }} />
              ))}
            </div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>{singularLabel} Name</th>
                  <th style={{ width: '120px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const displayName = item.categoryName || item.brandName || item.productColorName || item.sizeName || '';
                  return (
                    <tr key={item._id}>
                      <td>
                        <div className="flex items-center gap-sm">
                          {activeTab === 'colors' && item.hexCode && (
                            <span
                              aria-hidden="true"
                              style={{
                                width: '22px',
                                height: '22px',
                                borderRadius: '50%',
                                backgroundColor: item.hexCode,
                                border: '1px solid var(--color-border-strong)',
                                flexShrink: 0,
                              }}
                            />
                          )}
                          {activeTab === 'categories' && item.categoryImage && (
                            <img
                              src={item.categoryImage}
                              alt=""
                              style={{ width: '32px', height: '32px', borderRadius: '6px', objectFit: 'cover', border: '1px solid var(--color-border)' }}
                            />
                          )}
                          <span style={{ fontWeight: 600 }}>{displayName}</span>
                          {item.totalProducts !== undefined && (
                            <span className="tabular-nums" style={{ fontSize: '0.78rem', color: 'var(--color-gray-500)', marginLeft: 'auto' }}>
                              {item.totalProducts} products
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="flex items-center gap-xs">
                          <button
                            type="button"
                            aria-label={`Edit ${displayName}`}
                            className="admin-icon-btn"
                            onClick={() => openEdit(item)}
                          >
                            <Edit size={15} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${displayName}`}
                            className="admin-icon-btn danger"
                            onClick={() => setDeleteConfirmId(item._id)}
                          >
                            <Trash2 size={15} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {items.length === 0 && (
                  <tr>
                    <td colSpan={2} style={{ padding: '32px', textAlign: 'center', color: 'var(--color-gray-500)' }}>
                      No {activeTab} found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        <div className="admin-card">
          <h2 className="admin-card-title">
            <Plus size={18} aria-hidden="true" /> Add {singularLabel}
          </h2>
          <form onSubmit={handleAdd}>
            <div className="input-group">
              <label htmlFor="attr-new-name" className="label">Name *</label>
              <input
                id="attr-new-name"
                type="text"
                className="input"
                value={newItem}
                onChange={(e) => setNewItem(e.target.value)}
                required
              />
            </div>

            {activeTab === 'categories' && (
              <div className="input-group">
                <label htmlFor="attr-cat-image" className="label">Image URL (Optional)</label>
                <input
                  id="attr-cat-image"
                  type="url"
                  className="input"
                  value={categoryImage}
                  onChange={(e) => setCategoryImage(e.target.value)}
                  placeholder="https://example.com/category.jpg"
                />
              </div>
            )}

            {activeTab === 'colors' && (
              <div className="input-group">
                <label htmlFor="attr-color-hex" className="label">Color Swatch ({hexCode})</label>
                <input
                  id="attr-color-hex"
                  type="color"
                  style={{ width: '100%', height: '42px', padding: '2px', border: '1px solid var(--color-border-strong)', borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}
                  value={hexCode}
                  onChange={(e) => setHexCode(e.target.value)}
                />
              </div>
            )}

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Add {singularLabel}
            </button>
          </form>
        </div>
      </div>

      <Modal
        isOpen={Boolean(deleteConfirmId)}
        onClose={() => setDeleteConfirmId(null)}
        title={`Delete ${singularLabel}?`}
        maxWidth="380px"
      >
        <p style={{ fontSize: '0.9rem', color: 'var(--color-gray-600)', marginBottom: '22px' }}>
          This cannot be undone.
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

      <Modal
        isOpen={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        title={`Edit ${singularLabel}`}
        maxWidth="400px"
      >
        <div className="input-group">
          <label htmlFor="attr-edit-name" className="label">Name</label>
          <input id="attr-edit-name" type="text" className="input" value={editName} onChange={(e) => setEditName(e.target.value)} />
        </div>
        {activeTab === 'colors' && (
          <div className="input-group">
            <label htmlFor="attr-edit-hex" className="label">Color ({editHex})</label>
            <input
              id="attr-edit-hex"
              type="color"
              style={{ width: '100%', height: '42px', padding: '2px', border: '1px solid var(--color-border-strong)', borderRadius: 'var(--radius-sm)' }}
              value={editHex}
              onChange={(e) => setEditHex(e.target.value)}
            />
          </div>
        )}
        <div className="flex gap-sm" style={{ marginTop: '20px' }}>
          <button type="button" className="btn btn-primary flex-1" onClick={() => void handleSaveEdit()}>
            <Save size={15} aria-hidden="true" /> Save Changes
          </button>
          <button type="button" className="btn btn-outline flex-1" onClick={() => setEditingItem(null)}>
            Cancel
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default AdminAttributes;
