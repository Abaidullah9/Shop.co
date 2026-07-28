import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';

const ResetPassword = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      return setError('Passwords do not match');
    }
    
    setError('');
    setMessage('');
    setLoading(true);

    try {
      await api.post(`/users/reset-password/${token}`, { newPassword: password });
      setMessage('Password reset successfully. You can now login.');
      setTimeout(() => navigate('/auth/login'), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to reset password. Link may be invalid or expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ padding: '80px 0', maxWidth: '400px', margin: '0 auto' }}>
      <div style={{ marginBottom: '16px' }}>
        <Link to="/" style={{ color: 'var(--color-gray-500)', textDecoration: 'none', fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          ← Back to Store
        </Link>
      </div>
      <h1 style={{ fontSize: '2rem', marginBottom: '8px', textAlign: 'center' }}>Reset Password</h1>
      <p style={{ color: 'var(--color-gray-500)', marginBottom: '32px', textAlign: 'center' }}>
        Enter your new password below.
      </p>

      {message && <div style={{ padding: '16px', backgroundColor: '#d1fae5', color: '#10b981', borderRadius: '8px', marginBottom: '24px' }}>{message}</div>}
      {error && <div style={{ padding: '16px', backgroundColor: '#fee2e2', color: '#ef4444', borderRadius: '8px', marginBottom: '24px' }}>{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="input-group" style={{ marginBottom: '16px' }}>
          <label className="label">New Password</label>
          <input 
            type="password" 
            className="input" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            required 
            minLength={6}
          />
        </div>

        <div className="input-group" style={{ marginBottom: '32px' }}>
          <label className="label">Confirm New Password</label>
          <input 
            type="password" 
            className="input" 
            value={confirmPassword} 
            onChange={(e) => setConfirmPassword(e.target.value)} 
            required 
          />
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%', borderRadius: '62px', padding: '16px' }} disabled={loading}>
          {loading ? 'Resetting...' : 'Reset Password'}
        </button>
      </form>

      <div style={{ marginTop: '24px', textAlign: 'center' }}>
        <Link to="/auth/login" style={{ color: 'var(--color-gray-500)', textDecoration: 'underline' }}>Back to Login</Link>
      </div>
    </div>
  );
};

export default ResetPassword;
