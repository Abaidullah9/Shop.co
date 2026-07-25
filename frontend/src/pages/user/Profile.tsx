import { useAuth } from '../../context/AuthContext';
import { Shield, Mail, Phone, Calendar } from 'lucide-react';

const Profile = () => {
  const { user } = useAuth();

  if (!user) return null;

  const initials = user.userName?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';

  return (
    <div className="user-profile animate-slide-up">
      <div className="page-header">
        <h2>Personal Profile</h2>
      </div>
      
      <div className="profile-card">
        <div className="profile-header">
          <div className="profile-avatar">{initials}</div>
          <div className="profile-header-info">
            <h3>{user.userName}</h3>
            <p>{user.userEmail}</p>
          </div>
        </div>
        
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
          <span className="profile-value" style={{ color: (user as unknown as Record<string, unknown>).phoneNumber ? 'inherit' : 'var(--color-gray-500)' }}>
            {(user as unknown as Record<string, unknown>).phoneNumber as string || 'Not provided'}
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
            {(user as unknown as Record<string, unknown>).createdAt 
              ? new Date((user as unknown as Record<string, unknown>).createdAt as string).toLocaleDateString('en-US', { year: 'numeric', month: 'long' }) 
              : 'Recently joined'}
          </span>
        </div>
      </div>
      
      <button className="btn btn-outline" style={{ marginTop: '24px' }} onClick={() => {
        import('react-hot-toast').then(({ toast }) => toast('Coming soon: Edit Profile'));
      }}>
        Edit Profile
      </button>
    </div>
  );
};

export default Profile;
