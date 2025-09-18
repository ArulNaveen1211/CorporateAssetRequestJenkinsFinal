using CorporateAssetRequestAPI.DTOs;

namespace CorporateAssetRequestAPI.Services;

public interface IInventoryService
{
    /// <summary>
    /// Get all inventory items
    /// </summary>
    Task<IEnumerable<InventoryDto>> GetAllInventoryAsync();
    
    /// <summary>
    /// Get inventory item by asset type
    /// </summary>
    Task<InventoryDto?> GetInventoryByAssetTypeAsync(string assetType);
    
    /// <summary>
    /// Update inventory by asset type (for asset allocation)
    /// </summary>
    Task<InventoryDto> UpdateInventoryAsync(string assetType, UpdateInventoryDto dto);
    
    /// <summary>
    /// Create inventory item (legacy method)
    /// </summary>
    Task<InventoryDto> CreateInventoryAsync(string assetType, int quantity);

    
    /// <summary>
    /// Get inventory item by ID (for admin operations)
    /// </summary>
    Task<InventoryDto?> GetInventoryByIdAsync(int id);
    
    /// <summary>
    /// Create new inventory item using DTO (admin operation)
    /// </summary>
    Task<InventoryDto> CreateInventoryAsync(CreateInventoryDto dto);
    
    /// <summary>
    /// Update inventory item by ID (admin operation)
    /// </summary>
    Task<InventoryDto?> UpdateInventoryByIdAsync(int id, UpdateInventoryByIdDto dto);
    
    /// <summary>
    /// Delete inventory item by ID (admin operation)
    /// </summary>
    Task<bool> DeleteInventoryAsync(int id);
    
    /// <summary>
    /// Get all low stock items
    /// </summary>
    Task<IEnumerable<InventoryDto>> GetLowStockItemsAsync();
    
    /// <summary>
    /// Bulk update multiple inventory items (admin operation)
    /// </summary>
    Task BulkUpdateInventoryAsync(List<BulkUpdateItemDto> updates);
}
