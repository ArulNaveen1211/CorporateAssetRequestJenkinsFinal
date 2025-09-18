import api from './api';

const authService = {
  async login(email, password) {
    try {
      const response = await api.post('/auth/login', { email, password });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Login failed');
    }
  },

  async getCurrentUser() {
    try {
      const response = await api.get('/auth/me');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data || 'Failed to get user info');
    }
  },

  async register(userData) {
    try {
      const response = await api.post('/auth/register', userData);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data || 'Registration failed');
    }
  },

  async forgotPassword(email) {
    try {
      const response = await api.post('/auth/forgot-password', { email });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data || 'Failed to send reset email');
    }
  },

  async resetPassword(email, token, password) {
    try {
      const response = await api.post('/auth/reset-password', {
        email,
        token,
        password,
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data || 'Password reset failed');
    }
  },
};

export default authService;
