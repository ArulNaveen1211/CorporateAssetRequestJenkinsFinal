import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

function ProtectedRoute({ 
  children, 
  allowedRoles, 
  requiredRole, 
  requiredDepartment,
  requireDepartmentMatch = false 
}) {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Verifying access permissions...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to="/unauthorized" replace state={{ 
      message: `Access denied: ${requiredRole} role required`,
      userRole: user.role 
    }} />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace state={{ 
      message: `Access denied: Requires one of these roles: ${allowedRoles.join(', ')}`,
      userRole: user.role 
    }} />;
  }

  if (requiredDepartment && user.department !== requiredDepartment) {
    return <Navigate to="/unauthorized" replace state={{ 
      message: `Access denied: You can only access ${requiredDepartment} department resources`,
      userDepartment: user.department,
      requiredDepartment 
    }} />;
  }

  if (requireDepartmentMatch && user.role === 'DepartmentHead') {
   
    if (!user.department) {
      return <Navigate to="/unauthorized" replace state={{ 
        message: 'Access denied: Department information missing' 
      }} />;
    }
  }

  return children;
}

export default ProtectedRoute;
