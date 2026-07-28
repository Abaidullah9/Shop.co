import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Shield, Mail, Phone, Calendar, Edit3, Save, X, ArrowLeft } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const Profile = () => {
  const { user, checkAuth } = useAuth();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [userName, setUserName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const initials = user.userName?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';

  const handleStartEdit = () => {
    setUserName(user.userName);
    setPhoneNumber((user as any).phoneNumber || '');
    setEditing(true);
  };

  const handleCancel = () => {
    setEditing(false);
  };

  const handleSave = async () => {
    if (!userName.trim()) { toast.error('Name cannot be empty'); return; }
    setSaving(true);
    try {
      await api.put(`/users/${user._id}`, { userName: userName.trim(), phoneNumber: phoneNumber.trim() });
      toast.success('Profile updated!');
      setEditing(false);
      await checkAuth(); // Refresh user data
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="user-profile animate-slide-up">
      <div className="page-header flex items-center gap-md">
        <button className="btn-back hide-desktop" onClick={() => navigate(-1)}>
          <ArrowLeft size={18} /> Back
        </button>
        <h2 style={{ margin: 0 }}>Personal Profile</h2>
      </div>
      
      <div className="profile-card">
        <div className="profile-header">
          <div className="profile-avatar">{initials}</div>
          <div className="profile-header-info">
            <h3>{user.userName}</h3>
            <p>{user.userEmail}</p>
          </div>
        </div>
        
        {editing ? (
          <div style={{ padding: '24px 32px' }}>
            <div className="input-group">
              <label className="label">Full Name</label>
              <input className="input" type="text" value={userName} onChange={e => setUserName(e.target.value)} />
            </div>
            <div className="input-group">
              <label className="label">Phone Number</label>
              <input className="input" type="tel" value={phoneNumber} onChange={e => setPhoneNumber(e.target.value)} placeholder="+1 (555) 123-4567" />
            </div>
            <div className="flex gap-sm" style={{ marginTop: '16px' }}>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                <Save size={16} /> {saving ? 'Saving...' : 'Save Changes'}
              </button>
              <button className="btn btn-outline" onClick={handleCancel}>
                <X size={16} /> Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="profile-row">
              <span className="profile-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Mail size={16} /> Email Address
              </span>
              <span className="profile-value">{user.userEmail}</span>
            </div>
            <div className="profile-row">
              <span className="profile-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Phone size={16} /> Phone Number
              </span>
              <span className="profile-value" style={{ color: (user as any).phoneNumber ? 'inherit' : 'var(--color-gray-500)' }}>
                {(user as any).phoneNumber || 'Not provided'}
              </span>
            </div>
            <div className="profile-row">
              <span className="profile-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Shield size={16} /> Account Status
              </span>
              <span style={{ 
                display: 'inline-flex', alignItems: 'center', gap: '6px',
                padding: '4px 12px', borderRadius: '9999px',
                fontSize: '0.825rem', fontWeight: 600,
                background: '#ecfdf5', color: '#059669'
              }}>
                ● Active
              </span>
            </div>
            <div className="profile-row">
              <span className="profile-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Calendar size={16} /> Member Since
              </span>
              <span className="profile-value">
                {(user as any).createdAt 
                  ? new Date((user as any).createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long' }) 
                  : 'Recently joined'}
              </span>
            </div>
          </>
        )}
      </div>
      
      {!editing && (
        <button className="btn btn-outline" style={{ marginTop: '24px' }} onClick={handleStartEdit}>
          <Edit3 size={16} /> Edit Profile
        </button>
      )}
    </div>
  );
};

export default Profile;
