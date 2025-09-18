import api from './api';

const adminService = {
  async getUsers() {
    try {
      const response = await api.get('/admin/users');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data || 'Failed to fetch users');
    }
  },

  async updateUserRole(userId, role) {
    try {
      const response = await api.put(`/admin/users/${userId}/role`, role, {
        headers: {
          'Content-Type': 'application/json',
        },
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data || 'Failed to update user role');
    }
  },

  async updateUserStatus(userId, isActive) {
    try {
      const response = await api.put(`/admin/users/${userId}/status`, isActive, {
        headers: {
          'Content-Type': 'application/json',
        },
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data || 'Failed to update user status');
    }
  },

  async deleteUser(userId) {
    try {
      const response = await api.delete(`/admin/users/${userId}`);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data || 'Failed to delete user');
    }
  },

  async getAuditLogs(fromDate, toDate, userId) {
    try {
      const params = new URLSearchParams();
      if (fromDate) params.append('fromDate', fromDate);
      if (toDate) params.append('toDate', toDate);
      if (userId) params.append('userId', userId);

      const response = await api.get(`/admin/audit-logs?${params}`);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data || 'Failed to fetch audit logs');
    }
  },

  async getAnalytics() {
    try {
      const [statusResponse, departmentResponse, turnaroundResponse] = await Promise.all([
        api.get('/admin/analytics/requests-by-status'),
        api.get('/admin/analytics/requests-by-department'),
        api.get('/admin/analytics/turnaround-time'),
      ]);

      return {
        requestsByStatus: statusResponse.data,
        requestsByDepartment: departmentResponse.data,
        turnaroundTime: turnaroundResponse.data,
      };
    } catch (error) {
      throw new Error(error.response?.data || 'Failed to fetch analytics');
    }
  },
};

export default adminService;
