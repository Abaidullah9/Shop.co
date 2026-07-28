import { useState, useEffect } from 'react';
import { Plus, Trash2, MapPin, Phone, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAddress } from '../../context/AddressContext';

const Addresses = () => {
  const { addresses, loading, fetchAddresses } = useAddress();
  const navigate = useNavigate();
  const [success, setSuccess] = useState('');

  const [newAddress, setNewAddress] = useState({
    street: '',
    city: '',
    state: '',
    zipcode: '',
    country: '',
    phone: '',
    isDefault: false
  });

  let timeoutId: ReturnType<typeof setTimeout>;

  const showToast = (msg: string) => {
    setSuccess(msg);
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = setTimeout(() => setSuccess(''), 3000);
  };

  useEffect(() => {
    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [timeoutId]);

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/shipping-addresses', newAddress);
      showToast('Address added successfully!');
      setNewAddress({ street: '', city: '', state: '', zipcode: '', country: '', phone: '', isDefault: false });
      fetchAddresses();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      showToast(err.response?.data?.message || 'Failed to add address');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!window.confirm('Delete this address?')) return;
    try {
      await api.delete(`/shipping-addresses/${id}`);
      fetchAddresses();
      showToast('Address deleted');
    } catch {
      showToast('Failed to delete address');
    }
  };

  return (
    <div className="user-addresses animate-slide-up">
      {success && (
        <div className="toast-container">
          <div className="toast toast-success">✓ {success}</div>
        </div>
      )}

      <div className="page-header flex items-center gap-md">
        <button className="btn-back hide-desktop" onClick={() => navigate(-1)}>
          <ArrowLeft size={18} /> Back
        </button>
        <h2 style={{ margin: 0 }}>Shipping Addresses</h2>
      </div>

      <div style={{ display: 'flex', gap: '28px', alignItems: 'flex-start' }}>
        {/* Existing Addresses */}
        <div style={{ flex: 2 }}>
          {loading ? (
            <div className="empty-state">
              <div className="skeleton" style={{ height: '120px', marginBottom: '12px' }} />
              <div className="skeleton" style={{ height: '120px' }} />
            </div>
          ) : addresses.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">
                <MapPin size={36} />
              </div>
              <p>You haven't saved any addresses yet.</p>
              <p style={{ fontSize: '0.9rem', color: 'var(--color-gray-500)' }}>Add one using the form →</p>
            </div>
          ) : (
            <div className="address-grid">
              {addresses.map((address) => (
                <div key={address._id} className="address-card">
                  {address.isDefault && (
                    <div className="address-default-badge">✓ Default</div>
                  )}
                  <div className="address-street">{address.street}</div>
                  <div className="address-detail">
                    {address.city}, {address.state} {address.zipcode}
                  </div>
                  <div className="address-detail">{address.country}</div>
                  <div className="address-phone">
                    <Phone size={14} /> {address.phone}
                  </div>
                  
                  <div className="address-actions">
                    <button className="address-delete-btn" onClick={() => handleDeleteAddress(address._id)}>
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add New Address Form */}
        <div className="new-address-form" style={{ flex: 1, minWidth: '320px' }}>
          <h3><Plus size={18} /> New Address</h3>
          <form onSubmit={handleAddAddress}>
            <div className="input-group">
              <label className="label">Street</label>
              <input type="text" className="input" placeholder="123 Main Street" value={newAddress.street} onChange={e => setNewAddress({...newAddress, street: e.target.value})} required />
            </div>
            
            <div className="form-row">
              <div className="input-group">
                <label className="label">City</label>
                <input type="text" className="input" placeholder="New York" value={newAddress.city} onChange={e => setNewAddress({...newAddress, city: e.target.value})} required />
              </div>
              <div className="input-group">
                <label className="label">State</label>
                <input type="text" className="input" placeholder="NY" value={newAddress.state} onChange={e => setNewAddress({...newAddress, state: e.target.value})} required />
              </div>
            </div>

            <div className="form-row">
              <div className="input-group">
                <label className="label">Zip Code</label>
                <input type="text" className="input" placeholder="10001" value={newAddress.zipcode} onChange={e => setNewAddress({...newAddress, zipcode: e.target.value})} required />
              </div>
              <div className="input-group">
                <label className="label">Country</label>
                <input type="text" className="input" placeholder="United States" value={newAddress.country} onChange={e => setNewAddress({...newAddress, country: e.target.value})} required />
              </div>
            </div>

            <div className="input-group">
              <label className="label">Phone Number</label>
              <input type="tel" className="input" placeholder="+1 (555) 123-4567" value={newAddress.phone} onChange={e => setNewAddress({...newAddress, phone: e.target.value})} required />
            </div>

            <div style={{ marginBottom: '24px' }}>
              <label className="checkbox-wrapper">
                <input type="checkbox" checked={newAddress.isDefault} onChange={e => setNewAddress({...newAddress, isDefault: e.target.checked})} />
                Set as default address
              </label>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Save Address</button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Addresses;
