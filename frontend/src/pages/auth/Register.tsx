import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import './Auth.css';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await api.post('/users', {
        userName: name,
        userEmail: email,
        userPassword: password
      });
      
      // Backend sets httpOnly auth cookies automatically.
      // Update the auth context with the returned user data.
      const userData = response.data?.data;
      if (userData) {
        login(userData);
      }
      navigate('/');
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error.response?.data?.message || 'Failed to register. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page container">
      <div style={{ marginBottom: '16px' }}>
        <Link to="/" style={{ color: 'var(--color-gray-500)', textDecoration: 'none', fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          ← Back to Store
        </Link>
      </div>
      <div className="auth-card">
        <h2 className="auth-title">Create Account</h2>
        <p style={{ textAlign: 'center', color: 'var(--color-gray-500)', marginBottom: '28px', fontSize: '0.95rem' }}>
          Join SHOP.CO and start shopping today
        </p>

        {error && <div className="auth-error">⚠ {error}</div>}
        
        <form onSubmit={handleSubmit} className="auth-form flex flex-col">
          <input
            type="text"
            placeholder="Full Name"
            className="input auth-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <input
            type="email"
            placeholder="Email Address"
            className="input auth-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password (min 6 characters)"
            className="input auth-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Creating Account...' : 'Sign Up'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/auth/login">Log In</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
