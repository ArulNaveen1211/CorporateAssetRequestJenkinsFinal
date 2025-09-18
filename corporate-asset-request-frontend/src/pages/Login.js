import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import toastr from 'toastr';
const validateStrongPassword = (password) =>
  /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/.test(password);

function Login() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { login, getDashboardRoute } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
  
    // Password validation check
    if (!validateStrongPassword(formData.password)) {
      toastr.error(
        'Password must be at least 8 characters long and include both letters and numbers.',
        'Invalid Password'
      );
      setLoading(false);
      return;
    }
  
    try {
      const response = await login(formData.email, formData.password);
      const dashboardRoute = getDashboardRoute(response.user.role);
      navigate(dashboardRoute);
    } catch (err) {
      console.log('Full error object:', err); 
    
      let errorMessage = 'Something went wrong';
    
      try {
        if (err?.response?.data) {
          if (typeof err.response.data === 'string') {
            errorMessage = err.response.data;
          }
          else if (err.response.data.message) {
            errorMessage = err.response.data.message;
          }
          else {
            errorMessage = JSON.stringify(err.response.data);
          }
        } else if (err?.message) {
          errorMessage = err.message;
        } else {
          errorMessage = JSON.stringify(err);
        }
      } catch (parseError) {
        errorMessage = 'Unexpected error format';
      }
    
      setError(errorMessage);
      toastr.error(errorMessage)
    }
    finally {
      setLoading(false);
    }
  };
  

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleDemoLogin = async (email, password) => {
    setFormData({ email, password });
    setLoading(true);
    setError('');

    try {
      const response = await login(email, password);
      const dashboardRoute = getDashboardRoute(response.user.role);
      navigate(dashboardRoute);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h1 className="login-title">Corporate Asset Request System</h1>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="email">
              Email Address
            </label>
            <input
              type="email"
              id="email"
              name="email"
              className="form-input"
              value={formData.email}
              onChange={handleChange}
              required
              placeholder="Enter your email"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">
              Password
            </label>
            <input
              type="password"
              id="password"
              name="password"
              className="form-input"
              value={formData.password}
              onChange={handleChange}
              required
              placeholder="Enter your password"
              pattern="^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$"
 
            />
            <p style={{ color: 'red', fontSize: '14px', marginTop: '8px' }}>
  *Password must be at least 8 characters long and include at least one letter, one number, and one special character (@, $, !, %, *, ?, &).
</p>


          </div>

          {error && <div className="error">{error}</div>}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            style={{ width: '100%', marginTop: '20px' }}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '20px' }}>
          <a href="/forgot-password" style={{ color: '#3b82f6', textDecoration: 'none' }}>
            Forgot your password?
          </a>
        </div>
      </div>
    </div>
  );
}

export default Login;
