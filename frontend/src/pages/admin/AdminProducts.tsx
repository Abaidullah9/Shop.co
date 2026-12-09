import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Edit, Trash2, UploadCloud, Package } from 'lucide-react';
import { toast } from 'react-hot-toast';
import type { Category, Product } from '@shared/types';
import api from '../../services/api';
import Modal from '../../components/Modal';

const AdminProducts = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchFilter, setSearchFilter] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [bulkAction, setBulkAction] = useState('');
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false);
  const [statusConfirmTarget, setStatusConfirmTarget] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('');
  const navigate = useNavigate();
  const limit = 10;
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchFilter);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchFilter]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (debouncedSearch.trim()) params.append('search', debouncedSearch.trim());
      if (categoryFilter) params.append('categoryId', categoryFilter);
      const res = await api.get(`/products?${params}`);
      const data = res.data.data.products || res.data.data || [];
      setProducts(data);
      setTotalPages(res.data.data.totalPages || 1);
    } catch {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, categoryFilter]);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get('/categories', { signal: controller.signal })
      .then((res) => setCategories(res.data.data || []))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const executeDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget._id;
    setDeleteTarget(null);
    try {
      await api.delete(`/products/${id}`);
      toast.success('Product deleted');
      await fetchProducts();
    } catch {
      toast.error('Failed to delete product');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      toast.loading('Importing products from CSV...', { id: 'csv-upload' });
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/products/bulk', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(res.data.message || 'CSV import complete', { id: 'csv-upload' });
      await fetchProducts();
    } catch (error: unknown) {
      const axiosErr = error as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || 'Failed to upload CSV', { id: 'csv-upload' });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="admin-products">
      <div className="admin-page-header">
        <div className="flex items-center gap-md">
          <button type="button" className="btn-back hide-desktop" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <div>
            <h1 className="admin-page-title">Products</h1>
            <p className="admin-page-sub">Manage your garment catalog, variants, stock levels, and CSV imports.</p>
          </div>
        </div>

        <div className="admin-toolbar">
          <select
            aria-label="Filter products by category"
            className="input"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.categoryName}
              </option>
            ))}
          </select>
          <input
            type="search"
            aria-label="Search products"
            className="input"
            placeholder="Search products..."
            value={searchFilter}
            onChange={(e) => {
              setSearchFilter(e.target.value);
              setPage(1);
            }}
          />
          <input
            type="file"
            accept=".csv"
            ref={fileInputRef}
            aria-label="Upload product CSV file"
            style={{ display: 'none' }}
            onChange={(e) => void handleFileUpload(e)}
          />
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <UploadCloud size={16} aria-hidden="true" /> Import CSV
          </button>
          <Link to="/admin/products/add" className="btn btn-primary btn-sm">
            <Plus size={16} aria-hidden="true" /> Add Product
          </Link>
        </div>
      </div>

      {selectedProducts.length > 0 && (
        <div className="admin-bulk-bar">
          <span style={{ fontSize: '0.875rem', fontWeight: 700 }}>{selectedProducts.length} selected</span>
          <select
            aria-label="Bulk product action"
            className="input"
            style={{ width: 'auto', minHeight: '36px' }}
            value={bulkAction}
            onChange={(e) => setBulkAction(e.target.value)}
          >
            <option value="">Choose action...</option>
            <option value="activate">Activate All</option>
            <option value="deactivate">Deactivate All</option>
            <option value="delete">Delete All</option>
          </select>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              if (!bulkAction) {
                toast.error('Select a bulk action');
                return;
              }
              setBulkConfirmOpen(true);
            }}
            disabled={!bulkAction}
          >
            Apply
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedProducts([])}>
            Clear
          </button>
        </div>
      )}

      {loading ? (
        <div
          className="grid gap-md"
          style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}
          aria-busy="true"
          aria-label="Loading products"
        >
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="skeleton" style={{ height: '300px', borderRadius: 'var(--radius-lg)' }} />
          ))}
        </div>
      ) : (
        <div>
          <div className="grid gap-md" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
            {products.map((product) => (
              <article
                key={product._id}
                className="admin-card"
                style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
              >
                <div style={{ height: '180px', background: 'var(--color-surface-subtle)', position: 'relative' }}>
                  <div style={{ position: 'absolute', top: '10px', left: '10px', zIndex: 2 }}>
                    <input
                      type="checkbox"
                      aria-label={`Select ${product.productName}`}
                      checked={selectedProducts.includes(product._id)}
                      onChange={(e) => {
                        if (e.target.checked) setSelectedProducts((prev) => [...prev, product._id]);
                        else setSelectedProducts((prev) => prev.filter((id) => id !== product._id));
                      }}
                      style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#0b0b0c' }}
                    />
                  </div>
                  {product.productImages?.[0]?.url ? (
                    <img
                      src={product.productImages[0].url}
                      alt={product.productName}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <div className="flex items-center justify-center" style={{ width: '100%', height: '100%', color: 'var(--color-gray-500)', fontSize: '0.85rem' }}>
                      No Image
                    </div>
                  )}
                  <div style={{ position: 'absolute', top: '10px', right: '10px' }}>
                    <button
                      type="button"
                      className={`admin-pill ${product.isActive ? 'active' : 'inactive'}`}
                      aria-label={`Toggle visibility for ${product.productName}`}
                      onClick={() => setStatusConfirmTarget(product)}
                    >
                      {product.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </div>
                </div>

                <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <h2
                    style={{
                      fontFamily: 'var(--font-body)',
                      fontSize: '0.975rem',
                      margin: '0 0 8px',
                      fontWeight: 700,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {product.productName}
                  </h2>

                  <div className="flex justify-between tabular-nums" style={{ fontSize: '0.825rem', color: 'var(--color-gray-500)', marginBottom: '16px', flex: 1 }}>
                    <span>
                      Stock: <strong style={{ color: 'var(--color-ink)' }}>{product.totalStock || 0}</strong>
                    </span>
                    <span>
                      Sold: <strong style={{ color: 'var(--color-ink)' }}>{product.totalSold || 0}</strong>
                    </span>
                  </div>

                  <div className="flex gap-xs items-center" style={{ borderTop: '1px solid var(--color-border)', paddingTop: '14px' }}>
                    <Link to={`/admin/products/${product._id}/edit`} className="btn btn-outline btn-sm flex-1">
                      <Edit size={14} aria-hidden="true" /> Edit
                    </Link>
                    <Link to={`/admin/products/${product._id}/variants`} className="btn btn-outline btn-sm flex-1">
                      Variants
                    </Link>
                    <button
                      type="button"
                      className="admin-icon-btn danger"
                      aria-label={`Delete ${product.productName}`}
                      onClick={() => setDeleteTarget(product)}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            ))}

            {products.length === 0 && (
              <div className="admin-card empty-state" style={{ gridColumn: '1 / -1' }}>
                <div className="empty-state-icon">
                  <Package size={32} aria-hidden="true" />
                </div>
                <h3>No products found</h3>
                <p>Add a new product or adjust your active filters.</p>
                <Link to="/admin/products/add" className="btn btn-primary btn-sm">
                  <Plus size={15} aria-hidden="true" /> Add Product
                </Link>
              </div>
            )}
          </div>

          {totalPages > 1 && (
            <div className="admin-card admin-table-footer" style={{ marginTop: '20px', borderTop: '1px solid var(--color-border)' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </button>
              <span className="tabular-nums">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={page === totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      <Modal
        isOpen={Boolean(statusConfirmTarget)}
        onClose={() => setStatusConfirmTarget(null)}
        title="Update Product Visibility"
        maxWidth="380px"
      >
        <p style={{ fontSize: '0.9rem', color: 'var(--color-gray-600)', marginBottom: '22px' }}>
          {statusConfirmTarget?.isActive
            ? `Hide "${statusConfirmTarget.productName}" from the storefront?`
            : `Publish "${statusConfirmTarget?.productName}" to the storefront?`}
        </p>
        <div className="flex gap-sm">
          <button
            type="button"
            className="btn btn-primary flex-1"
            onClick={async () => {
              if (!statusConfirmTarget) return;
              const target = statusConfirmTarget;
              setStatusConfirmTarget(null);
              try {
                await api.patch(`/products/${target._id}/status`, { status: !target.isActive });
                toast.success('Product status updated');
                await fetchProducts();
              } catch {
                toast.error('Failed to update product status');
              }
            }}
          >
            Confirm
          </button>
          <button type="button" className="btn btn-outline flex-1" onClick={() => setStatusConfirmTarget(null)}>
            Cancel
          </button>
        </div>
      </Modal>

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Product?"
        maxWidth="380px"
      >
        <p style={{ fontSize: '0.9rem', color: 'var(--color-gray-600)', marginBottom: '22px' }}>
          Delete <strong>{deleteTarget?.productName}</strong>? Its variants will also be deactivated.
        </p>
        <div className="flex gap-sm">
          <button type="button" className="btn btn-danger flex-1" onClick={() => void executeDelete()}>
            Delete
          </button>
          <button type="button" className="btn btn-outline flex-1" onClick={() => setDeleteTarget(null)}>
            Cancel
          </button>
        </div>
      </Modal>

      <Modal
        isOpen={bulkConfirmOpen}
        onClose={() => setBulkConfirmOpen(false)}
        title="Confirm Bulk Action"
        maxWidth="420px"
      >
        <p style={{ fontSize: '0.9rem', color: 'var(--color-gray-600)', marginBottom: '22px' }}>
          {bulkAction === 'delete'
            ? `Permanently delete ${selectedProducts.length} selected product${selectedProducts.length !== 1 ? 's' : ''}?`
            : `${bulkAction === 'activate' ? 'Activate' : 'Deactivate'} ${selectedProducts.length} selected product${selectedProducts.length !== 1 ? 's' : ''}?`}
        </p>
        <div className="flex gap-sm">
          <button
            type="button"
            className={`btn flex-1 ${bulkAction === 'delete' ? 'btn-danger' : 'btn-primary'}`}
            onClick={async () => {
              setBulkConfirmOpen(false);
              try {
                await Promise.all(
                  selectedProducts.map((id) =>
                    bulkAction === 'delete'
                      ? api.delete(`/products/${id}`)
                      : api.patch(`/products/${id}/status`, { status: bulkAction === 'activate' })
                  )
                );
                toast.success(`Updated ${selectedProducts.length} products`);
                setSelectedProducts([]);
                setBulkAction('');
                await fetchProducts();
              } catch {
                toast.error('Failed to perform bulk action');
              }
            }}
          >
            Confirm
          </button>
          <button type="button" className="btn btn-outline flex-1" onClick={() => setBulkConfirmOpen(false)}>
            Cancel
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default AdminProducts;
