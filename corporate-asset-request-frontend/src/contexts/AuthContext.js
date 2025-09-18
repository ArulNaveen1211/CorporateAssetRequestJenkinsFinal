import React, { createContext, useContext, useReducer, useEffect } from 'react';
import authService from '../services/authService';
import { useToast } from './ToastContext';

const AuthContext = createContext();

const initialState = {
  user: null,
  token: localStorage.getItem('token'),
  isAuthenticated: false,
  loading: true,
};

function authReducer(state, action) {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'LOGIN_SUCCESS':
      return {
        ...state,
        user: {
          ...action.payload.user,
          department: action.payload.user.department,
          role: action.payload.user.role,
          canApproveDepartment: action.payload.user.role === 'DepartmentHead',
          canApproveAll: ['AssetManager', 'Admin'].includes(action.payload.user.role)
        },
        token: action.payload.token,
        isAuthenticated: true,
        loading: false,
      };
    case 'LOGOUT':
      return {
        ...state,
        user: null,
        token: null,
        isAuthenticated: false,
        loading: false,
      };
    case 'UPDATE_USER':
      return {
        ...state,
        user: { ...state.user, ...action.payload },
      };
    default:
      return state;
  }
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, initialState);
  const { showToast } = useToast();

  useEffect(() => {
    const initializeAuth = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const user = await authService.getCurrentUser();
          dispatch({ type: 'LOGIN_SUCCESS', payload: { user, token } });
        } catch (error) {
          localStorage.removeItem('token');
          dispatch({ type: 'LOGOUT' });
        }
      } else {
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    };

    initializeAuth();
  }, []);

  const login = async (email, password) => {
    try {
      const response = await authService.login(email, password);
      localStorage.setItem('token', response.token);
      dispatch({ type: 'LOGIN_SUCCESS', payload: response });
      showToast(`Welcome back, ${response.user.firstName}! Logged in as ${response.user.role}`, 'success');
      return response;
    } catch (error) {
      showToast(error.message || 'Login failed', 'error');
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    dispatch({ type: 'LOGOUT' });
    showToast('Logged out successfully', 'info');
  };

  const updateUser = (userData) => {
    dispatch({ type: 'UPDATE_USER', payload: userData });
  };

  const getDashboardRoute = (role) => {
    switch (role) {
      case 'Employee':
        return '/employee';
      case 'AssetManager':
        return '/asset-manager';
      case 'DepartmentHead':
        return '/department-head';
      case 'Admin':
        return '/admin';
      default:
        return '/login';
    }
  };
  const isEmployee = () => state.user?.role === 'Employee';
  const isDepartmentHead = () => state.user?.role === 'DepartmentHead';
  const isAssetManager = () => state.user?.role === 'AssetManager';
  const isAdmin = () => state.user?.role === 'Admin';
  const getUserDepartment = () => state.user?.department;
  
  const canApproveRequests = () => {
    return ['DepartmentHead', 'AssetManager', 'Admin'].includes(state.user?.role);
  };
  
  const canAccessAllDepartments = () => {
    return ['AssetManager', 'Admin'].includes(state.user?.role);
  };
  
  const canAccessDepartment = (department) => {
    if (canAccessAllDepartments()) return true;
    return state.user?.department === department;
  };

  const value = {
    ...state,
    login,
    logout,
    updateUser,
    getDashboardRoute,
    isEmployee,
    isDepartmentHead,
    isAssetManager,
    isAdmin,
    getUserDepartment,
    canApproveRequests,
    canAccessAllDepartments,
    canAccessDepartment,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
