using CorporateAssetRequestAPI.Data;
using CorporateAssetRequestAPI.DTOs;
using CorporateAssetRequestAPI.Models;
using Microsoft.EntityFrameworkCore;

namespace CorporateAssetRequestAPI.Services;

public class InventoryService : IInventoryService
{
    private readonly ApplicationDbContext _context;
    private readonly IAuditService _auditService;
    private readonly ILogger<InventoryService> _logger;

    public InventoryService(ApplicationDbContext context, IAuditService auditService, ILogger<InventoryService> logger)
    {
        _context = context;
        _auditService = auditService;
        _logger = logger;
    }

    public async Task<IEnumerable<InventoryDto>> GetAllInventoryAsync()
    {
        var inventory = await _context.Inventories.OrderBy(i => i.AssetType).ToListAsync();
        return inventory.Select(MapToDto).ToList();
    }

    public async Task<InventoryDto?> GetInventoryByAssetTypeAsync(string assetType)
    {
        var inventory = await _context.Inventories
            .FirstOrDefaultAsync(i => i.AssetType.ToLower() == assetType.ToLower());

        return inventory != null ? MapToDto(inventory) : null;
    }

    public async Task<InventoryDto> UpdateInventoryAsync(string assetType, UpdateInventoryDto dto)
    {
        var inventory = await _context.Inventories
            .FirstOrDefaultAsync(i => i.AssetType.ToLower() == assetType.ToLower());

        if (inventory == null)
        {
            inventory = new Inventory
            {
                AssetType = assetType,
                TotalQuantity = 0,
                AvailableQuantity = 0,
                LastUpdated = DateTime.UtcNow
            };
            _context.Inventories.Add(inventory);
        }

        switch (dto.Action)
        {
            case InventoryAction.Add:
                inventory.TotalQuantity += dto.Quantity;
                inventory.AvailableQuantity += dto.Quantity;
                break;
            case InventoryAction.Remove:
                inventory.TotalQuantity = Math.Max(0, inventory.TotalQuantity - dto.Quantity);
                inventory.AvailableQuantity = Math.Max(0, inventory.AvailableQuantity - dto.Quantity);
                break;
            case InventoryAction.Set:
                inventory.TotalQuantity = dto.Quantity;
                inventory.AvailableQuantity = dto.Quantity;
                break;
        }

        inventory.LastUpdated = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return MapToDto(inventory);
    }

    public async Task<InventoryDto> CreateInventoryAsync(string assetType, int quantity)
    {
        var inventory = new Inventory
        {
            AssetType = assetType,
            TotalQuantity = quantity,
            AvailableQuantity = quantity,
            LastUpdated = DateTime.UtcNow
        };

        _context.Inventories.Add(inventory);
        await _context.SaveChangesAsync();
        return MapToDto(inventory);
    }

    public async Task<InventoryDto?> GetInventoryByIdAsync(int id)
    {
        var inventory = await _context.Inventories.FindAsync(id);
        return inventory != null ? MapToDto(inventory) : null;
    }

    public async Task<InventoryDto> CreateInventoryAsync(CreateInventoryDto dto)
    {
        if (dto.AvailableQuantity > dto.TotalQuantity)
        {
            throw new ArgumentException("Available quantity cannot exceed total quantity");
        }

        var existingInventory = await _context.Inventories
            .FirstOrDefaultAsync(i => i.AssetType.ToLower() == dto.AssetType.ToLower());

        if (existingInventory != null)
        {
            throw new ArgumentException($"Asset type '{dto.AssetType}' already exists");
        }

        var inventory = new Inventory
        {
            AssetType = dto.AssetType.Trim(),
            TotalQuantity = dto.TotalQuantity,
            AvailableQuantity = dto.AvailableQuantity,
            LastUpdated = DateTime.UtcNow
          
        };

        _context.Inventories.Add(inventory);
        await _context.SaveChangesAsync();

        await _auditService.LogActionAsync(
            "system",
            "INVENTORY_CREATE",
            "Inventory",
            inventory.Id.ToString(),
            null,
            new { 
                AssetType = dto.AssetType,
                TotalQuantity = dto.TotalQuantity,
                AvailableQuantity = dto.AvailableQuantity,
                ComputedStatus = inventory.Status
            }
        );

        return MapToDto(inventory);
    }

    public async Task<InventoryDto?> UpdateInventoryByIdAsync(int id, UpdateInventoryByIdDto dto)
    {
        if (dto.AvailableQuantity > dto.TotalQuantity)
        {
            throw new ArgumentException("Available quantity cannot exceed total quantity");
        }

        var inventory = await _context.Inventories.FindAsync(id);
        if (inventory == null) return null;

        var existingInventory = await _context.Inventories
            .FirstOrDefaultAsync(i => i.AssetType.ToLower() == dto.AssetType.ToLower() && i.Id != id);

        if (existingInventory != null)
        {
            throw new ArgumentException($"Asset type '{dto.AssetType}' already exists");
        }

        var oldValues = new {
            AssetType = inventory.AssetType,
            TotalQuantity = inventory.TotalQuantity,
            AvailableQuantity = inventory.AvailableQuantity,
            Status = inventory.Status
        };

        inventory.AssetType = dto.AssetType.Trim();
        inventory.TotalQuantity = dto.TotalQuantity;
        inventory.AvailableQuantity = dto.AvailableQuantity;
        inventory.LastUpdated = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        var newValues = new {
            AssetType = inventory.AssetType,
            TotalQuantity = inventory.TotalQuantity,
            AvailableQuantity = inventory.AvailableQuantity,
            ComputedStatus = inventory.Status
        };

        await _auditService.LogActionAsync(
            "system",
            "INVENTORY_UPDATE",
            "Inventory",
            inventory.Id.ToString(),
            oldValues,
            newValues
        );

        return MapToDto(inventory);
    }

    public async Task<bool> DeleteInventoryAsync(int id)
    {
        var inventory = await _context.Inventories.FindAsync(id);
        if (inventory == null) return false;

        var oldValues = new {
            AssetType = inventory.AssetType,
            TotalQuantity = inventory.TotalQuantity,
            AvailableQuantity = inventory.AvailableQuantity,
            Status = inventory.Status
        };

        _context.Inventories.Remove(inventory);
        await _context.SaveChangesAsync();

        await _auditService.LogActionAsync(
            "system",
            "INVENTORY_DELETE",
            "Inventory",
            id.ToString(),
            oldValues,
            null
        );

        return true;
    }

    public async Task<IEnumerable<InventoryDto>> GetLowStockItemsAsync()
    {
        
        var lowStockItems = await _context.Inventories
            .Where(i => i.Status == InventoryStatus.LowStock || i.Status == InventoryStatus.OutOfStock)
            .OrderBy(i => i.AssetType)
            .ToListAsync();

        return lowStockItems.Select(MapToDto).ToList();
    }

    public async Task BulkUpdateInventoryAsync(List<BulkUpdateItemDto> updates)
    {
        if (!updates.Any())
        {
            throw new ArgumentException("No updates provided");
        }

        foreach (var update in updates)
        {
            if (update.AvailableQuantity > update.TotalQuantity)
            {
                throw new ArgumentException($"Available quantity cannot exceed total quantity for item ID: {update.Id}");
            }

            var inventory = await _context.Inventories.FindAsync(update.Id);
            if (inventory == null)
            {
                throw new ArgumentException($"No inventory found with ID: {update.Id}");
            }

            var existingInventory = await _context.Inventories
                .FirstOrDefaultAsync(i => i.AssetType.ToLower() == update.AssetType.ToLower() && i.Id != update.Id);

            if (existingInventory != null)
            {
                throw new ArgumentException($"Asset type '{update.AssetType}' already exists");
            }

            inventory.AssetType = update.AssetType.Trim();
            inventory.TotalQuantity = update.TotalQuantity;
            inventory.AvailableQuantity = update.AvailableQuantity;
            inventory.LastUpdated = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();

        await _auditService.LogActionAsync(
            "system",
            "INVENTORY_BULK_UPDATE",
            "Inventory",
            updates.Count.ToString(),
            null,
            new { UpdatedItemsCount = updates.Count }
        );
    }

   
    private static InventoryDto MapToDto(Inventory inventory)
    {
        return new InventoryDto
        {
            Id = inventory.Id,
            AssetType = inventory.AssetType,
            TotalQuantity = inventory.TotalQuantity,
            AvailableQuantity = inventory.AvailableQuantity,
            Status = inventory.Status, 
            LastUpdated = inventory.LastUpdated
        };
    }
}
