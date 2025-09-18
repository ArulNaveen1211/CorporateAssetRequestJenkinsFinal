import api from './api';

const assetRequestService = {
  async createRequest(requestData) {
    try {
      const response = await api.post('/assetrequest', requestData);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data || 'Failed to create request');
    }
  },

  async getMyRequests() {
    try {
      const response = await api.get('/assetrequest/my-requests');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data || 'Failed to fetch requests');
    }
  },

  async getAllRequests() {
    try {
      const response = await api.get('/assetrequest/all');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data || 'Failed to fetch requests');
    }
  },
  async getPendingRequests() {
    try {
      const response = await api.get('/assetrequest/pending');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data || 'Failed to fetch pending requests');
    }
  },
  async getEscalatedRequests() {
    try {
      const response = await api.get('/assetrequest/escalated');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data || 'Failed to fetch escalated requests');
    }
  },
  async departmentHeadApproveReject(id, isApproved, comments) {
    try {
      const response = await api.put(`/assetrequest/${id}/department-head-approve-reject`, {
        isApproved,
        comments,
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data || 'Failed to update request');
    }
  },

  async assetManagerApproveReject(id, isApproved, comments) {
    try {
      const response = await api.put(`/assetrequest/${id}/asset-manager-approve-reject`, {
        isApproved,
        comments,
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data || 'Failed to update request');
    }
  },
  async allocateAsset(id, assetId, deliveryDate) {
    try {
      const response = await api.put(`/assetrequest/${id}/allocate`, {
        assetId,
        deliveryDate,
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data || 'Failed to allocate asset');
    }
  },
  getStatusText(status) {
    switch (status) {
      case 1: return 'Pending Review';
      case 2: return 'Approved by Department Head';
      case 3: return 'Approved for Allocation';
      case 4: return 'Rejected';
      case 5: return 'Asset Allocated';
      case 6: return 'Delivered';
      default: return 'Unknown';
    }
  },

  getWorkflowStage(status, urgency) {
    switch (status) {
      case 1: // Pending
        return urgency === 3 ? 'Awaiting Department Head Approval' : 'Awaiting Asset Manager Review';
      case 2: // DepartmentHeadApproved
        return 'Awaiting Asset Manager Allocation';
      case 3: // AssetManagerApproved
        return 'Ready for Asset Allocation';
      case 4: // Rejected
        return 'Request Rejected';
      case 5: // Allocated
        return 'Asset Allocated - Pending Delivery';
      case 6: // Delivered
        return 'Request Complete';
      default:
        return 'Unknown Stage';
    }
  },

  getStatusClass(status) {
    switch (status) {
      case 1: return 'status-pending';
      case 2: return 'status-department-approved';
      case 3: return 'status-approved';
      case 4: return 'status-rejected';
      case 5: return 'status-allocated';
      case 6: return 'status-delivered';
      default: return 'status-pending';
    }
  }
};

export default assetRequestService;
