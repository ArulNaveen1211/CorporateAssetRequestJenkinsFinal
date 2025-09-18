import api from './api';

const inventoryService = {
  async getAllInventory() {
    try {
      console.log('Fetching all inventory...');
      const response = await api.get('/inventory');
      
      if (!response.data) {
        throw new Error('No data received from server');
      }
      
      console.log('All inventory fetched:', response.data.length, 'items');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch inventory:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch inventory');
    }
  },

  async getInventoryByAssetType(assetType) {
    try {
      console.log('Fetching inventory for asset type:', assetType);
      const response = await api.get(`/inventory/byname/${encodeURIComponent(assetType)}`);
      
      if (!response.data) {
        throw new Error('No data received from server');
      }
      
      console.log('Asset type inventory fetched:', response.data);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch inventory item:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch inventory item');
    }
  },
  async updateInventory(assetType, quantity, action) {
    try {
      console.log('Updating inventory:', { assetType, quantity, action });
      
      const requestData = {
        quantity: parseInt(quantity),
        action 
      };
      
      const response = await api.put(`/inventory/byname/${encodeURIComponent(assetType)}`, requestData);
      
      if (!response.data) {
        throw new Error('No data received from server');
      }
      
      console.log('Inventory updated:', response.data);
      return response.data;
    } catch (error) {
      console.error('Failed to update inventory:', error);
      throw new Error(error.response?.data?.message || 'Failed to update inventory');
    }
  },
  async createInventory(assetType, quantity) {
    try {
      console.log('➕ Creating inventory:', { assetType, quantity });
      
      const requestData = {
        assetType: assetType.trim(),
        totalQuantity: parseInt(quantity),
        availableQuantity: parseInt(quantity),
        status: 1 
      };
      if (!requestData.assetType) {
        throw new Error('Asset type is required');
      }
      if (requestData.totalQuantity <= 0) {
        throw new Error('Quantity must be greater than 0');
      }
      
      const response = await api.post('/inventory', requestData);
      
      if (!response.data || !response.data.id) {
        throw new Error('Invalid response from server');
      }
      
      console.log('Inventory created:', response.data);
      return response.data;
    } catch (error) {
      console.error('Failed to create inventory item:', error);
      throw new Error(error.response?.data?.message || error.message || 'Failed to create inventory item');
    }
  },
  async addAsset(assetData) {
    try {
      console.log('Adding new asset:', assetData);
      
   
      const validatedData = {
        assetType: String(assetData.assetType || '').trim(),
        totalQuantity: parseInt(assetData.totalQuantity) || 0,
        availableQuantity: parseInt(assetData.availableQuantity) || 0,
        status: parseInt(assetData.status) || 1
      };
      if (!validatedData.assetType) {
        throw new Error('Asset Type is required');
      }
      if (validatedData.totalQuantity <= 0) {
        throw new Error('Total Quantity must be greater than 0');
      }
      if (validatedData.availableQuantity < 0) {
        throw new Error('Available Quantity cannot be negative');
      }
      if (validatedData.availableQuantity > validatedData.totalQuantity) {
        throw new Error('Available Quantity cannot exceed Total Quantity');
      }
      
      const response = await api.post('/inventory', validatedData);
      if (!response.data || !response.data.id) {
        throw new Error('Invalid response from server - missing ID');
      }

      const result = {
        ...response.data,
        lastUpdated: response.data.lastUpdated || new Date().toISOString()
      };
      
      console.log('Asset added successfully:', result);
      return result;
    } catch (error) {
      console.error('Failed to add asset:', error);
      throw new Error(error.response?.data?.message || error.message || 'Failed to add asset');
    }
  },

  async updateAsset(id, assetData) {
    try {
      console.log('Updating asset:', { id, assetData });
      
      // Input validation
      const validatedData = {
        assetType: String(assetData.assetType || '').trim(),
        totalQuantity: parseInt(assetData.totalQuantity) || 0,
        availableQuantity: parseInt(assetData.availableQuantity) || 0,
        status: parseInt(assetData.status) || 1
      };
      
      // Business logic validation
      if (!validatedData.assetType) {
        throw new Error('Asset Type is required');
      }
      if (validatedData.totalQuantity <= 0) {
        throw new Error('Total Quantity must be greater than 0');
      }
      if (validatedData.availableQuantity < 0) {
        throw new Error('Available Quantity cannot be negative');
      }
      if (validatedData.availableQuantity > validatedData.totalQuantity) {
        throw new Error('Available Quantity cannot exceed Total Quantity');
      }
      
      const response = await api.put(`/inventory/${id}`, validatedData);
      
      // Response validation
      if (!response.data) {
        throw new Error('No data received from server');
      }
      
      // Ensure response has all required fields with proper types
      const result = {
        id: response.data.id || id,
        assetType: String(response.data.assetType || validatedData.assetType),
        totalQuantity: parseInt(response.data.totalQuantity) || validatedData.totalQuantity,
        availableQuantity: parseInt(response.data.availableQuantity) || validatedData.availableQuantity,
        status: parseInt(response.data.status) || validatedData.status,
        lastUpdated: response.data.lastUpdated || new Date().toISOString()
      };
      
      console.log('Asset updated successfully:', result);
      return result;
    } catch (error) {
      console.error('Failed to update asset:', error);
      throw new Error(error.response?.data?.message || error.message || 'Failed to update asset');
    }
  },

  async deleteAsset(id) {
    try {
      console.log('Deleting asset:', id);
      
      if (!id) {
        throw new Error('Asset ID is required');
      }
      
      const response = await api.delete(`/inventory/${id}`);
      
      console.log('Asset deleted successfully:', id);
      return response.data || { success: true, id };
    } catch (error) {
      console.error('Failed to delete asset:', error);
      throw new Error(error.response?.data?.message || error.message || 'Failed to delete asset');
    }
  },
  async getAssetById(id) {
    try {
      console.log('Fetching asset by ID:', id);
      
      if (!id) {
        throw new Error('Asset ID is required');
      }
      
      const response = await api.get(`/inventory/item/${id}`);
      
      if (!response.data) {
        throw new Error('Asset not found');
      }
      
      console.log('Asset fetched by ID:', response.data);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch asset:', error);
      throw new Error(error.response?.data?.message || error.message || 'Failed to fetch asset');
    }
  },

  async getLowStockAssets() {
    try {
      console.log('Fetching low stock assets...');
      const response = await api.get('/inventory/low-stock');
      
      if (!response.data) {
        throw new Error('No data received from server');
      }
      
      console.log('Low stock assets fetched:', response.data.length, 'items');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch low stock assets:', error);
      throw new Error(error.response?.data?.message || error.message || 'Failed to fetch low stock assets');
    }
  },

  async bulkUpdateAssets(updates) {
    try {
      console.log('Bulk updating assets:', updates.length, 'items');
      
      if (!updates || !Array.isArray(updates) || updates.length === 0) {
        throw new Error('Updates array is required and must not be empty');
      }
      
      // Validate each update
      const validatedUpdates = updates.map((update, index) => {
        if (!update.id) {
          throw new Error(`Update item ${index + 1} is missing ID`);
        }
        
        return {
          id: update.id,
          assetType: String(update.assetType || '').trim(),
          totalQuantity: parseInt(update.totalQuantity) || 0,
          availableQuantity: parseInt(update.availableQuantity) || 0,
          status: parseInt(update.status) || 1
        };
      });
      
      const response = await api.put('/inventory/bulk-update', { updates: validatedUpdates });
      
      console.log('Bulk update completed');
      return response.data;
    } catch (error) {
      console.error('Failed to bulk update assets:', error);
      throw new Error(error.response?.data?.message || error.message || 'Failed to bulk update assets');
    }
  }
};

export default inventoryService;
