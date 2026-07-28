import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const res = await api.post('/users/forgot-password', { userEmail: email });
      setMessage(res.data.message || 'Reset link sent to your email (if it exists).');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to send reset link.');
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
      <h1 style={{ fontSize: '2rem', marginBottom: '8px', textAlign: 'center' }}>Forgot Password</h1>
      <p style={{ color: 'var(--color-gray-500)', marginBottom: '32px', textAlign: 'center' }}>
        Enter your email to receive a password reset link.
      </p>

      {message && <div style={{ padding: '16px', backgroundColor: '#d1fae5', color: '#10b981', borderRadius: '8px', marginBottom: '24px' }}>{message}</div>}
      {error && <div style={{ padding: '16px', backgroundColor: '#fee2e2', color: '#ef4444', borderRadius: '8px', marginBottom: '24px' }}>{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="input-group" style={{ marginBottom: '24px' }}>
          <label className="label">Email Address</label>
          <input 
            type="email" 
            className="input" 
            value={email} 
            onChange={(e) => setEmail(e.target.value)} 
            required 
            placeholder="john@example.com"
          />
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%', borderRadius: '62px', padding: '16px' }} disabled={loading}>
          {loading ? 'Sending...' : 'Send Reset Link'}
        </button>
      </form>

      <div style={{ marginTop: '24px', textAlign: 'center' }}>
        <Link to="/auth/login" style={{ color: 'var(--color-gray-500)', textDecoration: 'underline' }}>Back to Login</Link>
      </div>
    </div>
  );
};

export default ForgotPassword;
