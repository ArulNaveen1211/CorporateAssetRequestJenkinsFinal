import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import EmployeeDashboard from './pages/Employee/Dashboard';
import AssetManagerDashboard from './pages/AssetManager/Dashboard';
import DepartmentHeadDashboard from './pages/DepartmentHead/Dashboard';
import AdminDashboard from './pages/Admin/Dashboard';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Unauthorized from './pages/Unauthorized';
import './styles/App.css';

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Router>
          <div className="App">
            <Routes>
     
              <Route path="/login" element={<Login />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/unauthorized" element={<Unauthorized />} />
              
            
              <Route path="/dashboard" element={<DashboardRouter />} />
              
     
              <Route 
                path="/employee/*" 
                element={
                  <ProtectedRoute allowedRoles={['Employee']}>
                    <EmployeeDashboard />
                  </ProtectedRoute>
                } 
              />
              
              <Route 
                path="/department-head/*" 
                element={
                  <ProtectedRoute 
                    allowedRoles={['DepartmentHead']}
                    requireDepartmentMatch={true}
                  >
                    <DepartmentHeadDashboard />
                  </ProtectedRoute>
                } 
              />
              
              <Route 
                path="/asset-manager/*" 
                element={
                  <ProtectedRoute allowedRoles={['AssetManager', 'Admin']}>
                    <AssetManagerDashboard />
                  </ProtectedRoute>
                } 
              />
              
              <Route 
                path="/admin/*" 
                element={
                  <ProtectedRoute allowedRoles={['Admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                } 
              />
       
              <Route path="/" element={<RootRouter />} />
              
              <Route path="*" element={<Navigate to="/unauthorized" replace />} />
            </Routes>
          </div>
        </Router>
      </AuthProvider>
    </ToastProvider>
  );
}

function DashboardRouter() {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading your dashboard...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  switch (user.role) {
    case 'Employee':
      return <Navigate to="/employee" replace />;
    case 'DepartmentHead':
      return <Navigate to="/department-head" replace />;
    case 'AssetManager':
      return <Navigate to="/asset-manager" replace />;
    case 'Admin':
      return <Navigate to="/admin" replace />;
    default:
      return <Navigate to="/unauthorized" replace />;
  }
}

function RootRouter() {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Checking authentication...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }


  return <Navigate to="/dashboard" replace />;
}

export default App;
