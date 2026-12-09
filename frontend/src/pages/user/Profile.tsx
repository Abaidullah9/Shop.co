import { useState } from 'react';
import { Shield, Mail, Phone, Calendar, Edit3, Save, X, ArrowLeft } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const Profile = () => {
  const { user, checkAuth } = useAuth();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [userName, setUserName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const initials =
    user.userName
      ?.split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'U';

  const isActive = user.userStatus !== false;

  const handleStartEdit = () => {
    setUserName(user.userName);
    setPhoneNumber(user.phoneNumber || '');
    setEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim()) {
      toast.error('Name cannot be empty');
      return;
    }
    setSaving(true);
    try {
      await api.put(`/users/${user._id}`, {
        userName: userName.trim(),
        phoneNumber: phoneNumber.trim(),
      });
      toast.success('Profile updated');
      setEditing(false);
      await checkAuth();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="user-profile animate-slide-up">
      <div className="page-header flex items-center gap-md">
        <button type="button" className="btn-back hide-desktop" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} aria-hidden="true" /> Back
        </button>
        <h2 style={{ margin: 0 }}>Personal Profile</h2>
      </div>

      <div className="profile-card">
        <div className="profile-header">
          <div className="profile-avatar" aria-hidden="true">
            {initials}
          </div>
          <div className="profile-header-info">
            <h3>{user.userName}</h3>
            <p>{user.userEmail}</p>
          </div>
        </div>

        {editing ? (
          <form onSubmit={handleSave} className="profile-edit-body">
            <div className="input-group">
              <label htmlFor="profile-name" className="label">Full Name</label>
              <input
                id="profile-name"
                className="input"
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                required
              />
            </div>
            <div className="input-group">
              <label htmlFor="profile-phone" className="label">Phone Number</label>
              <input
                id="profile-phone"
                className="input"
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+1 (555) 123-4567"
              />
            </div>
            <div className="flex gap-sm" style={{ marginTop: '16px' }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                <Save size={15} aria-hidden="true" /> {saving ? 'Saving...' : 'Save Changes'}
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing(false)}>
                <X size={15} aria-hidden="true" /> Cancel
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="profile-row">
              <span className="profile-label">
                <Mail size={16} aria-hidden="true" /> Email Address
              </span>
              <span className="profile-value">{user.userEmail}</span>
            </div>
            <div className="profile-row">
              <span className="profile-label">
                <Phone size={16} aria-hidden="true" /> Phone Number
              </span>
              <span className={`profile-value${user.phoneNumber ? '' : ' muted'}`}>
                {user.phoneNumber || 'Not provided'}
              </span>
            </div>
            <div className="profile-row">
              <span className="profile-label">
                <Shield size={16} aria-hidden="true" /> Account Status
              </span>
              <span className={`status-badge ${isActive ? 'active' : 'inactive'}`}>
                {isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div className="profile-row">
              <span className="profile-label">
                <Calendar size={16} aria-hidden="true" /> Member Since
              </span>
              <span className="profile-value">
                {user.createdAt
                  ? new Date(user.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                    })
                  : 'Recently joined'}
              </span>
            </div>
          </>
        )}
      </div>

      {!editing && (
        <button type="button" className="btn btn-outline btn-sm" style={{ marginTop: '20px' }} onClick={handleStartEdit}>
          <Edit3 size={15} aria-hidden="true" /> Edit Profile
        </button>
      )}
    </div>
  );
};

export default Profile;
