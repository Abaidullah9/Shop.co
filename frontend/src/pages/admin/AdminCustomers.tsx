import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const AdminCustomers = () => {
  const [customers, setCustomers] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 10;

  useEffect(() => {
    api.get(`/users?page=${page}&limit=${limit}`)
      .then(res => {
        setCustomers(res.data.data.users || []);
        setTotalPages(res.data.data.totalPages || 1);
      })
      .catch(() => {
        setError('Failed to load customers.');
      });
  }, [page]);

  return (
    <div className="admin-customers">
      <h1 style={{ fontSize: '1.5rem', marginBottom: '24px' }}>Customer List</h1>
      {error && <div style={{ padding: '16px', backgroundColor: '#fee2e2', color: '#ef4444', borderRadius: '8px', marginBottom: '24px' }}>{error}</div>}
      <div style={{ backgroundColor: 'var(--color-white)', borderRadius: '12px', border: '1px solid var(--color-gray-100)', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead style={{ backgroundColor: 'var(--color-gray-50)', borderBottom: '1px solid var(--color-gray-100)' }}>
            <tr>
              <th style={{ padding: '16px' }}>Name</th>
              <th style={{ padding: '16px' }}>Email</th>
              <th style={{ padding: '16px' }}>Phone</th>
              <th style={{ padding: '16px' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c._id} style={{ borderBottom: '1px solid var(--color-gray-100)' }}>
                <td style={{ padding: '16px' }}>{c.userName}</td>
                <td style={{ padding: '16px' }}>{c.userEmail}</td>
                <td style={{ padding: '16px' }}>{c.phoneNumber || 'N/A'}</td>
                <td style={{ padding: '16px' }}>
                  <button 
                    onClick={async () => {
                      try {
                        await api.patch(`/users/${c._id}/status`, { status: !c.userStatus });
                        setCustomers(customers.map(cust => cust._id === c._id ? { ...cust, userStatus: !c.userStatus } : cust));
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
              </tr>
            ))}
            {customers.length === 0 && (
              <tr>
                <td colSpan={4} style={{ padding: '32px', textAlign: 'center', color: 'var(--color-gray-500)' }}>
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
    </div>
  );
};

export default AdminCustomers;
