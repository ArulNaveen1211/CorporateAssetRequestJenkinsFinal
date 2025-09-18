import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

function Unauthorized() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  
  const state = location.state || {};
  const defaultMessage = "You don't have permission to access this resource.";

  const handleGoToDashboard = () => {
    if (user) {
      switch (user.role) {
        case 'Employee':
          navigate('/employee');
          break;
        case 'DepartmentHead':
          navigate('/department-head');
          break;
        case 'AssetManager':
          navigate('/asset-manager');
          break;
        case 'Admin':
          navigate('/admin');
          break;
        default:
          navigate('/login');
      }
    }
  };

  return (
    <div className="unauthorized-page">
      <div className="unauthorized-container">
        <div className="unauthorized-icon">
          <span className="icon"></span>
        </div>
        
        <h1 className="title">Access Denied</h1>
        
        <div className="error-message">
          <p className="main-message">{state.message || defaultMessage}</p>
          
          {user && (
            <div className="user-info">
              <div className="info-card">
                <h3>Your Current Access Level:</h3>
                <p><strong>Role:</strong> {user.role}</p>
                {user.department && (
                  <p><strong>Department:</strong> {user.department}</p>
                )}
              </div>
            </div>
          )}
          
          {state.requiredRole && (
            <div className="requirement-info">
              <div className="info-card warning">
                <h3>Required Access Level:</h3>
                <p><strong>Required Role:</strong> {state.requiredRole}</p>
                {state.requiredDepartment && (
                  <p><strong>Required Department:</strong> {state.requiredDepartment}</p>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="unauthorized-actions">
          {user && (
            <button 
              onClick={handleGoToDashboard}
              className="btn btn-primary"
            >
              Go to Your Dashboard
            </button>
          )}
          <button 
            onClick={() => navigate('/login')}
            className="btn btn-secondary"
          >
            Switch Account
          </button>
          {user && (
            <button 
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="btn btn-outline"
            >
              Logout
            </button>
          )}
        </div>

        <div className="help-text">
          <div className="help-card">
            <h4>Need Help?</h4>
            <p>If you believe this is an error, please:</p>
            <ul>
              <li><strong>Department Head:</strong> Contact your manager for department-specific access</li>
              <li><strong>Asset Manager:</strong> Contact system admin for system-wide permissions</li>
              <li><strong>Technical Issues:</strong> Contact IT support</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Unauthorized;
