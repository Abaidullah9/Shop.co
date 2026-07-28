import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import './Auth.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loginType, setLoginType] = useState<'Customer' | 'Admin'>('Customer');
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    try {
      const response = await api.post('/users/login', {
        userEmail: email,
        userPassword: password,
        loginType: loginType
      });
      
      const userData = response.data.data.user;
      const roleData = response.data.data.role;
      
      if (loginType === 'Admin') {
        if (!roleData) {
          setError('Role information not found');
          setLoading(false);
          return;
        }
        const roleName = typeof roleData === 'string' ? roleData : roleData?.roleName;
        if (roleName !== 'Admin') {
          setError('Access denied. You do not have admin privileges.');
          setLoading(false);
          return;
        }
      }
      
      login(userData, roleData);
      
      const userRoleName = typeof roleData === 'string' ? roleData : roleData?.roleName;
      if (userRoleName === 'Admin') {
        navigate('/admin');
      } else {
        navigate('/');
      }
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error.response?.data?.message || 'Failed to login. Please try again.');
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
        <h2 className="auth-title">Log in to SHOP.CO</h2>
        
        <div className="auth-tabs">
          <button 
            type="button"
            className={`auth-tab ${loginType === 'Customer' ? 'active' : ''}`}
            onClick={() => { setLoginType('Customer'); setError(''); }}
          >
            Customer
          </button>
          <button 
            type="button"
            className={`auth-tab ${loginType === 'Admin' ? 'active' : ''}`}
            onClick={() => { setLoginType('Admin'); setError(''); }}
          >
            Admin
          </button>
        </div>

        {error && <div className="auth-error">⚠ {error}</div>}
        
        <form onSubmit={handleSubmit} className="auth-form flex flex-col">
          <input
            type="email"
            placeholder={`${loginType} Email`}
            className="input auth-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            className="input auth-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          
          <div className="auth-options">
            <label className="checkbox-wrapper">
              <input type="checkbox" /> Remember me
            </label>
            <Link to="/auth/forgot-password">Forgot password?</Link>
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Logging in...' : 'Log In'}
          </button>
        </form>

        <p className="auth-footer">
          Don't have an account? <Link to="/auth/register">Sign Up</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
