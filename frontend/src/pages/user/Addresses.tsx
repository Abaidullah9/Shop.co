import { useState } from 'react';
import { Plus, Trash2, MapPin, Phone, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../../services/api';
import { useAddress } from '../../context/AddressContext';
import Modal from '../../components/Modal';

const Addresses = () => {
  const { addresses, loading, fetchAddresses } = useAddress();
  const navigate = useNavigate();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [newAddress, setNewAddress] = useState({
    street: '',
    city: '',
    state: '',
    zipcode: '',
    country: '',
    phone: '',
    isDefault: false,
  });

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/shipping-addresses', newAddress);
      toast.success('Address saved');
      setNewAddress({ street: '', city: '', state: '', zipcode: '', country: '', phone: '', isDefault: false });
      await fetchAddresses();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || 'Failed to add address');
    }
  };

  const handleDeleteAddress = async () => {
    if (!deleteId) return;
    const idToDelete = deleteId;
    setDeleteId(null);
    try {
      await api.delete(`/shipping-addresses/${idToDelete}`);
      await fetchAddresses();
      toast.success('Address deleted');
    } catch {
      toast.error('Failed to delete address');
    }
  };

  return (
    <div className="user-addresses animate-slide-up">
      <div className="page-header flex items-center gap-md">
        <button type="button" className="btn-back hide-desktop" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} aria-hidden="true" /> Back
        </button>
        <h2 style={{ margin: 0 }}>Shipping Addresses</h2>
      </div>

      <div className="addresses-split">
        <div>
          {loading ? (
            <div className="flex flex-col gap-md">
              <div className="skeleton" style={{ height: '130px' }} />
              <div className="skeleton" style={{ height: '130px' }} />
            </div>
          ) : addresses.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">
                <MapPin size={32} aria-hidden="true" />
              </div>
              <p>You haven't saved any shipping addresses yet.</p>
            </div>
          ) : (
            <div className="address-grid">
              {addresses.map((address) => (
                <div key={address._id} className="address-card">
                  {address.isDefault && <div className="address-default-badge">✓ Default</div>}
                  <div className="address-street">{address.street}</div>
                  <div className="address-detail">
                    {address.city}, {address.state} {address.zipcode}
                  </div>
                  <div className="address-detail">{address.country}</div>
                  <div className="address-phone">
                    <Phone size={14} aria-hidden="true" /> {address.phone}
                  </div>

                  <div className="address-actions">
                    <button
                      type="button"
                      className="address-delete-btn"
                      onClick={() => address._id && setDeleteId(address._id)}
                    >
                      <Trash2 size={14} aria-hidden="true" /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="new-address-form">
          <h3>
            <Plus size={18} aria-hidden="true" /> Add New Address
          </h3>
          <form onSubmit={handleAddAddress}>
            <div className="input-group">
              <label htmlFor="addr-street" className="label">Street</label>
              <input
                id="addr-street"
                type="text"
                className="input"
                placeholder="123 Main Street"
                value={newAddress.street}
                onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                required
              />
            </div>

            <div className="form-row">
              <div className="input-group">
                <label htmlFor="addr-city" className="label">City</label>
                <input
                  id="addr-city"
                  type="text"
                  className="input"
                  placeholder="New York"
                  value={newAddress.city}
                  onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                  required
                />
              </div>
              <div className="input-group">
                <label htmlFor="addr-state" className="label">State</label>
                <input
                  id="addr-state"
                  type="text"
                  className="input"
                  placeholder="NY"
                  value={newAddress.state}
                  onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="input-group">
                <label htmlFor="addr-zip" className="label">Zip Code</label>
                <input
                  id="addr-zip"
                  type="text"
                  className="input"
                  placeholder="10001"
                  value={newAddress.zipcode}
                  onChange={(e) => setNewAddress({ ...newAddress, zipcode: e.target.value })}
                  required
                />
              </div>
              <div className="input-group">
                <label htmlFor="addr-country" className="label">Country</label>
                <input
                  id="addr-country"
                  type="text"
                  className="input"
                  placeholder="United States"
                  value={newAddress.country}
                  onChange={(e) => setNewAddress({ ...newAddress, country: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="addr-phone" className="label">Phone Number</label>
              <input
                id="addr-phone"
                type="tel"
                className="input"
                placeholder="+1 (555) 123-4567"
                value={newAddress.phone}
                onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                required
              />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label className="checkbox-wrapper">
                <input
                  type="checkbox"
                  checked={newAddress.isDefault}
                  onChange={(e) => setNewAddress({ ...newAddress, isDefault: e.target.checked })}
                />
                Set as default shipping address
              </label>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Save Address
            </button>
          </form>
        </div>
      </div>

      <Modal
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        title="Delete Shipping Address?"
        maxWidth="380px"
      >
        <p style={{ color: 'var(--color-gray-600)', fontSize: '0.925rem', marginBottom: '24px' }}>
          This address will be permanently removed from your saved addresses.
        </p>
        <div className="flex gap-sm">
          <button type="button" className="btn btn-danger flex-1" onClick={() => void handleDeleteAddress()}>
            Delete
          </button>
          <button type="button" className="btn btn-outline flex-1" onClick={() => setDeleteId(null)}>
            Cancel
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default Addresses;
