import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { Trash2, Edit, X, Save, ShoppingBag, Copy, Shield, User, RefreshCw } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';

const AdminCustomers = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchFilter, setSearchFilter] = useState('');
  const [editingCustomer, setEditingCustomer] = useState<any>(null);
  const [editName, setEditName] = useState('');
  const [saving, setSaving] = useState(false);
  const [roles, setRoles] = useState<any[]>([]);
  const [roleChangeId, setRoleChangeId] = useState<string | null>(null);
  const [selectedRole, setSelectedRole] = useState('');
  const limit = 10;

  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get(`/users?page=${page}&limit=${limit}&search=${searchFilter}`);
      setCustomers(res.data.data.users || []);
      setTotalPages(res.data.data.totalPages || 1);
    } catch (error) {
      console.error(error);
      setError('Failed to load customers.');
      toast.error('Failed to load customers');
    } finally {
      setLoading(false);
    }
  }, [page, searchFilter]);

  useEffect(() => {
    fetchCustomers();
    // Fetch roles for role changer
    api.get('/roles').then(res => setRoles(res.data.data || [])).catch(() => {});
  }, [fetchCustomers]);

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this customer?')) return;
    try {
      await api.delete(`/users/${id}`);
      toast.success('Customer deleted');
      fetchCustomers();
    } catch (error) {
      console.error(error);
      toast.error('Failed to delete customer');
    }
  };

  const openEdit = (c: any) => {
    setEditingCustomer(c);
    setEditName(c.userName);
  };

    const handleSaveEdit = async () => {
    if (!editName.trim()) {
      toast.error('Name cannot be empty');
      return;
    }
    setSaving(true);
    try {
      await api.put(`/users/admin/${editingCustomer._id}`, { userName: editName });
      toast.success('Customer updated');
      setEditingCustomer(null);
      fetchCustomers();
    } catch (error) {
      console.error(error);
      toast.error('Failed to update customer');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-customers" style={{ position: 'relative' }}>
      <div className="flex justify-between items-center" style={{ marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div className="flex items-center gap-md">
          <button className="btn-back hide-desktop" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Customer List</h1>
        </div>
        <div className="flex gap-sm items-center">
          <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--color-gray-600)', whiteSpace: 'nowrap' }}>Filter by:</span>
          <input 
            type="text" 
            className="input" 
            placeholder="Search customers..." 
            style={{ padding: '8px 12px', fontSize: '0.875rem', width: '250px' }}
            value={searchFilter}
            onChange={(e) => {
              setSearchFilter(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>
      {error && <div style={{ padding: '16px', backgroundColor: '#fee2e2', color: '#ef4444', borderRadius: '8px', marginBottom: '24px' }}>{error}</div>}
      
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
          <div className="spinner" style={{ width: '40px', height: '40px', border: '3px solid #f3f3f3', borderTop: '3px solid var(--color-primary)', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
        </div>
      ) : (
        <div className="admin-table-wrapper">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone (Shipping)</th>
              <th>Role</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => {
              const roleName = c.userRole?.roleName || 'Customer';
              return (
              <tr key={c._id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: roleName === 'Admin' ? '#ede9fe' : '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      {roleName === 'Admin' ? <Shield size={14} color="#7c3aed" /> : <User size={14} color="#2563eb" />}
                    </div>
                    <div>
                      <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{c.userName}</span>
                      <span style={{ fontSize: '0.75rem', color: roleName === 'Admin' ? '#7c3aed' : '#2563eb', marginLeft: '6px', padding: '1px 6px', borderRadius: '4px', background: roleName === 'Admin' ? '#ede9fe' : '#dbeafe' }}>
                        {roleName}
                      </span>
                    </div>
                  </div>
                </td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span>{c.userEmail}</span>
                    <button
                      onClick={() => { navigator.clipboard.writeText(c.userEmail); toast.success('Email copied'); }}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px', color: '#9ca3af' }}
                      title="Copy email"
                    >
                      <Copy size={12} />
                    </button>
                  </div>
                </td>
                <td>{c.phoneNumber || 'N/A'}</td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '0.8rem', padding: '2px 8px', borderRadius: '4px', background: roleName === 'Admin' ? '#ede9fe' : '#dbeafe', color: roleName === 'Admin' ? '#7c3aed' : '#2563eb' }}>
                      {roleName}
                    </span>
                    <button
                      onClick={() => { setRoleChangeId(c._id); setSelectedRole(c.userRole?._id || ''); }}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', color: '#9ca3af' }}
                      title="Change role"
                    >
                      <RefreshCw size={14} />
                    </button>
                  </div>
                </td>
                <td>
                  <button 
                    onClick={async () => {
                      if (c._id === user?._id && c.userStatus === true) {
                        if (!window.confirm("Are you sure you want to deactivate your own admin account? You will be logged out immediately.")) {
                          return;
                        }
                      }
                      try {
                        await api.patch(`/users/${c._id}/status`, { status: !c.userStatus });
                        setCustomers(customers.map(cust => cust._id === c._id ? { ...cust, userStatus: !c.userStatus } : cust));
                        if (c._id === user?._id && c.userStatus === true) {
                          window.location.href = '/';
                        }
                      } catch (error) {
                        console.error(error);
                        toast.error('Failed to update status');
                      }
                    }}
                    style={{ 
                      padding: '4px 12px', 
                      borderRadius: '40px', 
                      fontSize: '0.875rem', 
                      backgroundColor: c.userStatus ? '#d1fae5' : '#fee2e2', 
                      color: c.userStatus ? '#10b981' : '#ef4444',
                      border: 'none',
                      cursor: 'pointer'
                    }}>
                    {c.userStatus ? 'Active' : 'Inactive'}
                  </button>
                </td>
                <td>
                  <Link to={`/admin/orders?search=${c._id}`} className="btn btn-outline" style={{ padding: '8px', marginRight: '4px' }} title="View Orders">
                    <ShoppingBag size={16} />
                  </Link>
                  <button onClick={() => openEdit(c)} className="btn btn-outline" style={{ padding: '8px', marginRight: '4px' }}>
                    <Edit size={16} />
                  </button>
                  <button onClick={() => handleDelete(c._id)} className="btn btn-outline" style={{ padding: '8px', color: '#ef4444', borderColor: '#ef4444' }}>
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            )})}
            {customers.length === 0 && (
              <tr>
                <td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: 'var(--color-gray-500)' }}>
                  No customers found.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {totalPages > 1 && (
          <div className="flex justify-between items-center" style={{ padding: '16px', borderTop: '1px solid var(--color-gray-100)' }}>
            <button 
              className="btn btn-outline" 
              disabled={page === 1} 
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>
            <span>Page {page} of {totalPages}</span>
            <button 
              className="btn btn-outline" 
              disabled={page === totalPages} 
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        )}
      </div>
      )}

      {/* Role Change Modal */}
      {roleChangeId && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div style={{
            backgroundColor: 'var(--color-white)', padding: '24px', borderRadius: '12px',
            width: '100%', maxWidth: '400px'
          }}>
            <div className="flex justify-between items-center" style={{ marginBottom: '16px' }}>
              <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Change User Role</h2>
              <button onClick={() => setRoleChangeId(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <div className="input-group">
              <label className="label">New Role</label>
              <select className="input" value={selectedRole} onChange={e => setSelectedRole(e.target.value)}>
                <option value="">Select Role</option>
                {roles.map((role) => (
                  <option key={role._id} value={role._id}>{role.roleName}</option>
                ))}
              </select>
            </div>
            <div className="flex gap-sm" style={{ marginTop: '24px' }}>
              <button className="btn btn-primary flex-1" onClick={async () => {
                if (!selectedRole) { toast.error('Select a role'); return; }
                try {
                  await api.put(`/users/${roleChangeId}/role`, { userRole: selectedRole });
                  toast.success('Role updated');
                  setRoleChangeId(null);
                  fetchCustomers();
                } catch (err) {
                  console.error(err);
                  toast.error('Failed to update role');
                }
              }}>
                <Shield size={16} /> Update Role
              </button>
              <button className="btn btn-outline flex-1" onClick={() => setRoleChangeId(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {editingCustomer && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div style={{
            backgroundColor: 'var(--color-white)', padding: '24px', borderRadius: '12px',
            width: '100%', maxWidth: '400px'
          }}>
            <div className="flex justify-between items-center" style={{ marginBottom: '16px' }}>
              <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Edit Customer</h2>
              <button onClick={() => setEditingCustomer(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <div className="input-group">
              <label className="label">Name</label>
              <input type="text" className="input" value={editName} onChange={e => setEditName(e.target.value)} />
            </div>
            <div className="flex gap-sm" style={{ marginTop: '24px' }}>
              <button className="btn btn-primary flex-1" onClick={handleSaveEdit} disabled={saving}>
                <Save size={16} /> {saving ? 'Saving...' : 'Save'}
              </button>
              <button className="btn btn-outline flex-1" onClick={() => setEditingCustomer(null)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCustomers;
