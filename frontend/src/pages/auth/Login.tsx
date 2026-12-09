import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import './Auth.css';

interface LocationState {
  from?: { pathname?: string; search?: string };
}

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loginType, setLoginType] = useState<'Customer' | 'Admin'>('Customer');

  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromLocation = (location.state as LocationState | null)?.from;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await api.post('/users/login', {
        userEmail: email.trim(),
        userPassword: password,
        loginType,
      });

      const userData = response.data.data.user;
      const roleData = response.data.data.role;
      const userRoleName = typeof roleData === 'string' ? roleData : roleData?.roleName;

      if (loginType === 'Admin' && userRoleName?.toLowerCase() !== 'admin') {
        await logout();
        setError('Access denied. This account does not have admin privileges.');
        return;
      }

      login(userData, roleData);

      const safeReturnPath =
        fromLocation?.pathname && fromLocation.pathname.startsWith('/') && !fromLocation.pathname.startsWith('/auth')
          ? `${fromLocation.pathname}${fromLocation.search || ''}`
          : null;

      if (safeReturnPath) {
        navigate(safeReturnPath, { replace: true });
      } else if (userRoleName?.toLowerCase() === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setError(axiosErr.response?.data?.message || 'Failed to sign in. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-back-row">
        <Link to="/" className="auth-back-link">
          <ArrowLeft size={16} aria-hidden="true" /> Back to Store
        </Link>
      </div>

      <div className="auth-card">
        <h1 className="auth-title">Sign In</h1>
        <p className="auth-subtitle">Welcome back to SHOP.CO</p>

        <div className="auth-tabs" role="tablist" aria-label="Account type">
          <button
            type="button"
            role="tab"
            aria-selected={loginType === 'Customer'}
            className={`auth-tab${loginType === 'Customer' ? ' active' : ''}`}
            onClick={() => {
              setLoginType('Customer');
              setError('');
            }}
          >
            Customer
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={loginType === 'Admin'}
            className={`auth-tab${loginType === 'Admin' ? ' active' : ''}`}
            onClick={() => {
              setLoginType('Admin');
              setError('');
            }}
          >
            Admin
          </button>
        </div>

        {error && (
          <div className="auth-error" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="input-group">
            <label htmlFor="login-email" className="label">{loginType} Email</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label htmlFor="login-password" className="label">Password</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="auth-options">
            <Link to="/auth/forgot-password">Forgot password?</Link>
          </div>

          <button type="submit" className="btn btn-primary auth-submit-btn" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="auth-footer">
          Don't have an account? <Link to="/auth/register">Create Account</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
