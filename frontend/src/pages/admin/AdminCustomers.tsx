import { useState, useEffect, useCallback, useMemo } from 'react';
import { toast } from 'react-hot-toast';
import { Trash2, Edit, Save, ShoppingBag, Copy, Shield, User as UserIcon, RefreshCw } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import type { Role, User } from '@shared/types';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import Modal from '../../components/Modal';
import { copyToClipboard } from '../../utils/clipboard';

const AdminCustomers = () => {
  const { user, logout, checkAuth } = useAuth();
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<User[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [editingCustomer, setEditingCustomer] = useState<User | null>(null);
  const [editName, setEditName] = useState('');
  const [saving, setSaving] = useState(false);
  const [roles, setRoles] = useState<Role[]>([]);
  const [roleChangeId, setRoleChangeId] = useState<string | null>(null);
  const [selectedRole, setSelectedRole] = useState('');
  const [savingRole, setSavingRole] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [selfDeactivateTarget, setSelfDeactivateTarget] = useState<User | null>(null);
  const limit = 10;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get('/roles', { signal: controller.signal })
      .then((res) => {
        const fetchedRoles = Array.isArray(res.data?.data)
          ? res.data.data
          : Array.isArray(res.data?.data?.roles)
            ? res.data.data.roles
            : [];
        setRoles(fetchedRoles);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const roleNameById = useMemo(
    () => new Map(roles.map((r) => [r._id, r.roleName])),
    [roles]
  );

  const resolveCustomerRole = useCallback(
    (customer: User) => {
      const roleObj =
        typeof customer.userRole === 'object' && customer.userRole !== null
          ? customer.userRole
          : null;
      const roleId =
        roleObj?._id ||
        (typeof customer.userRole === 'string' ? customer.userRole : '');
      const roleName =
        roleObj?.roleName ||
        (roleId ? roleNameById.get(roleId) : undefined) ||
        'Customer';
      const normalizedRole = roleName.trim().toLowerCase();
      const isAdminRole = normalizedRole === 'admin';
      const isCustomerRole = normalizedRole === 'customer';
      const rolePillClass = isAdminRole
        ? 'admin-role'
        : isCustomerRole
          ? 'customer-role'
          : 'custom-role';

      return { roleId, roleName, isAdminRole, rolePillClass };
    },
    [roleNameById]
  );

  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (debouncedSearch.trim()) {
        params.set('search', debouncedSearch.trim());
      }
      const res = await api.get(`/users?${params.toString()}`);
      setCustomers(res.data.data.users || []);
      setTotalPages(res.data.data.totalPages || 1);
    } catch {
      setError('Failed to load customers.');
      toast.error('Failed to load customers');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  useEffect(() => {
    void fetchCustomers();
  }, [fetchCustomers]);

  const executeDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget._id;
    setDeleteTarget(null);
    try {
      await api.delete(`/users/${id}`);
      toast.success('Customer deleted');
      await fetchCustomers();
    } catch {
      toast.error('Failed to delete customer');
    }
  };

  const toggleUserStatus = async (c: User) => {
    try {
      await api.patch(`/users/${c._id}/status`, { status: !c.userStatus });
      setCustomers((prev) =>
        prev.map((cust) => (cust._id === c._id ? { ...cust, userStatus: !c.userStatus } : cust))
      );
      toast.success(`Account ${!c.userStatus ? 'activated' : 'deactivated'}`);
      if (c._id === user?._id && c.userStatus === true) {
        await logout();
        navigate('/');
      }
    } catch {
      toast.error('Failed to update status');
    }
  };

  const openEdit = (c: User) => {
    setEditingCustomer(c);
    setEditName(c.userName);
  };

  const handleSaveEdit = async () => {
    if (!editingCustomer || !editName.trim()) {
      toast.error('Name cannot be empty');
      return;
    }
    setSaving(true);
    try {
      await api.put(`/users/admin/${editingCustomer._id}`, { userName: editName.trim() });
      toast.success('Customer updated');
      setEditingCustomer(null);
      await fetchCustomers();
    } catch {
      toast.error('Failed to update customer');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-customers">
      <div className="admin-page-header">
        <div className="flex items-center gap-md">
          <button type="button" className="btn-back hide-desktop" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <div>
            <h1 className="admin-page-title">Customers</h1>
            <p className="admin-page-sub">Manage user accounts, role permissions, and account status.</p>
          </div>
        </div>

        <div className="admin-toolbar">
          <input
            id="customer-search"
            aria-label="Search customers by name or email"
            type="search"
            className="input"
            placeholder="Search by name or email..."
            style={{ minWidth: '240px' }}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div role="alert" className="admin-alert-error">
          {error}
        </div>
      )}

      {loading ? (
        <div className="admin-card flex flex-col gap-sm" aria-busy="true" aria-label="Loading customers">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="skeleton" style={{ height: '50px' }} />
          ))}
        </div>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => {
                const { roleId, roleName, isAdminRole, rolePillClass } =
                  resolveCustomerRole(c);

                return (
                  <tr key={c._id}>
                    <td aria-label={c.userName}>
                      <div className="flex items-center gap-sm">
                        <div
                          aria-hidden="true"
                          style={{
                            width: '34px',
                            height: '34px',
                            borderRadius: '10px',
                            background: isAdminRole ? '#0b0b0c' : '#f4f4f5',
                            color: isAdminRole ? '#ffffff' : '#52525b',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {isAdminRole ? <Shield size={15} /> : <UserIcon size={15} />}
                        </div>
                        <span style={{ fontWeight: 600 }}>{c.userName}</span>
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center gap-xs">
                        <span>{c.userEmail}</span>
                        <button
                          type="button"
                          className="admin-icon-btn"
                          style={{ width: '28px', height: '28px', border: 'none' }}
                          aria-label={`Copy email for ${c.userName}`}
                          onClick={async () => {
                            const ok = await copyToClipboard(c.userEmail);
                            if (ok) toast.success('Email copied');
                          }}
                          title="Copy email"
                        >
                          <Copy size={13} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                    <td style={{ color: c.phoneNumber ? 'inherit' : 'var(--color-gray-500)' }}>
                      {c.phoneNumber || '—'}
                    </td>
                    <td>
                      <div className="flex items-center gap-xs">
                        <span className={`admin-pill ${rolePillClass}`}>
                          {isAdminRole && <Shield size={12} aria-hidden="true" />}
                          {roleName}
                        </span>
                        <button
                          type="button"
                          className="admin-icon-btn"
                          style={{ width: '28px', height: '28px' }}
                          aria-label={`Change role for ${c.userName}`}
                          onClick={() => {
                            setRoleChangeId(c._id);
                            setSelectedRole(roleId);
                          }}
                          title="Change role"
                        >
                          <RefreshCw size={13} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`admin-pill ${c.userStatus ? 'active' : 'inactive'}`}
                        aria-label={`Toggle status for ${c.userName} (currently ${c.userStatus ? 'Active' : 'Inactive'})`}
                        onClick={() => {
                          if (c._id === user?._id && c.userStatus === true) {
                            setSelfDeactivateTarget(c);
                          } else {
                            void toggleUserStatus(c);
                          }
                        }}
                      >
                        {c.userStatus ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td>
                      <div className="flex items-center gap-xs">
                        <Link
                          to={`/admin/orders?search=${encodeURIComponent(c._id)}`}
                          className="admin-icon-btn"
                          aria-label={`View orders for ${c.userName}`}
                          title="View Orders"
                        >
                          <ShoppingBag size={15} aria-hidden="true" />
                        </Link>
                        <button
                          type="button"
                          className="admin-icon-btn"
                          aria-label={`Edit ${c.userName}`}
                          title="Edit Name"
                          onClick={() => openEdit(c)}
                        >
                          <Edit size={15} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="admin-icon-btn danger"
                          aria-label={`Delete ${c.userName}`}
                          title="Delete Customer"
                          onClick={() => setDeleteTarget(c)}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {customers.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: 'var(--color-gray-500)' }}>
                    No customers match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {totalPages > 1 && (
            <div className="admin-table-footer">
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

      <Modal isOpen={Boolean(roleChangeId)} onClose={() => !savingRole && setRoleChangeId(null)} title="Change User Role" maxWidth="400px">
        <div className="input-group">
          <label htmlFor="select-user-role" className="label">New Role</label>
          <select id="select-user-role" className="input" value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)} disabled={savingRole}>
            <option value="">Select Role</option>
            {roles.map((role) => (
              <option key={role._id} value={role._id}>
                {role.roleName}
              </option>
            ))}
          </select>
        </div>
        <div className="flex gap-sm" style={{ marginTop: '20px' }}>
          <button
            type="button"
            className="btn btn-primary flex-1"
            disabled={savingRole || !selectedRole}
            onClick={async () => {
              if (!selectedRole || !roleChangeId) {
                toast.error('Select a role');
                return;
              }
              const targetUserId = roleChangeId;
              const matchedRoleName = roleNameById.get(selectedRole) || 'selected role';
              setSavingRole(true);
              try {
                const res = await api.put(`/users/${targetUserId}/role`, { userRole: selectedRole });
                const updatedRoleValue =
                  res.data?.data?.userRole && typeof res.data.data.userRole === 'object'
                    ? res.data.data.userRole
                    : { _id: selectedRole, roleName: matchedRoleName };
                setCustomers((prev) =>
                  prev.map((cust) =>
                    cust._id === targetUserId ? { ...cust, userRole: updatedRoleValue } : cust
                  )
                );
                toast.success(`Role updated to ${matchedRoleName}`);
                setRoleChangeId(null);
                await fetchCustomers();
                if (targetUserId === user?._id) {
                  await checkAuth();
                }
              } catch (err: unknown) {
                const msg =
                  (err as { response?: { data?: { message?: string } } })?.response?.data
                    ?.message || 'Failed to update role';
                toast.error(msg);
              } finally {
                setSavingRole(false);
              }
            }}
          >
            <Shield size={15} aria-hidden="true" /> {savingRole ? 'Updating...' : 'Update Role'}
          </button>
          <button type="button" className="btn btn-outline flex-1" disabled={savingRole} onClick={() => setRoleChangeId(null)}>
            Cancel
          </button>
        </div>
      </Modal>

      <Modal isOpen={Boolean(editingCustomer)} onClose={() => setEditingCustomer(null)} title="Edit Customer" maxWidth="400px">
        <div className="input-group">
          <label htmlFor="edit-customer-name" className="label">Full Name</label>
          <input id="edit-customer-name" type="text" className="input" value={editName} onChange={(e) => setEditName(e.target.value)} />
        </div>
        <div className="flex gap-sm" style={{ marginTop: '20px' }}>
          <button type="button" className="btn btn-primary flex-1" onClick={() => void handleSaveEdit()} disabled={saving}>
            <Save size={15} aria-hidden="true" /> {saving ? 'Saving...' : 'Save Changes'}
          </button>
          <button type="button" className="btn btn-outline flex-1" onClick={() => setEditingCustomer(null)}>
            Cancel
          </button>
        </div>
      </Modal>

      <Modal isOpen={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title="Delete Customer?" maxWidth="400px">
        <p style={{ color: 'var(--color-gray-600)', fontSize: '0.9rem', marginBottom: '22px' }}>
          Are you sure you want to delete <strong>{deleteTarget?.userName}</strong>? This action cannot be undone.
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

      <Modal isOpen={Boolean(selfDeactivateTarget)} onClose={() => setSelfDeactivateTarget(null)} title="Deactivate Your Own Account?" maxWidth="400px">
        <p style={{ color: 'var(--color-gray-600)', fontSize: '0.9rem', marginBottom: '22px' }}>
          Deactivating your own admin account will sign you out immediately.
        </p>
        <div className="flex gap-sm">
          <button
            type="button"
            className="btn btn-danger flex-1"
            onClick={() => {
              const target = selfDeactivateTarget;
              setSelfDeactivateTarget(null);
              if (target) void toggleUserStatus(target);
            }}
          >
            Deactivate & Sign Out
          </button>
          <button type="button" className="btn btn-outline flex-1" onClick={() => setSelfDeactivateTarget(null)}>
            Cancel
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default AdminCustomers;
