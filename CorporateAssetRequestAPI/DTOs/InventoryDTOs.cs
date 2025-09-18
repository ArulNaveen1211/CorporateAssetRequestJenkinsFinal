using CorporateAssetRequestAPI.Models;
using System.ComponentModel.DataAnnotations;

namespace CorporateAssetRequestAPI.DTOs;

public class InventoryDto
{
    public int Id { get; set; }
    public string AssetType { get; set; } = string.Empty;
    public int TotalQuantity { get; set; }
    public int AvailableQuantity { get; set; }
    public InventoryStatus Status { get; set; }
    public DateTime LastUpdated { get; set; }
}

public class UpdateInventoryDto
{
    [Required]
    public string AssetType { get; set; } = string.Empty;

    [Required]
    [Range(0, int.MaxValue)]
    public int Quantity { get; set; }

    [Required]
    public InventoryAction Action { get; set; }
}

public class CreateInventoryDto
{
    [Required]
    [StringLength(100, MinimumLength = 1)]
    public string AssetType { get; set; } = string.Empty;

    [Required]
    [Range(1, int.MaxValue, ErrorMessage = "Total quantity must be greater than 0")]
    public int TotalQuantity { get; set; }

    [Required]
    [Range(0, int.MaxValue, ErrorMessage = "Available quantity cannot be negative")]
    public int AvailableQuantity { get; set; }

    [Required]
    public InventoryStatus Status { get; set; }
}

public class UpdateInventoryByIdDto
{
    [Required]
    [StringLength(100, MinimumLength = 1)]
    public string AssetType { get; set; } = string.Empty;

    [Required]
    [Range(1, int.MaxValue, ErrorMessage = "Total quantity must be greater than 0")]
    public int TotalQuantity { get; set; }

    [Required]
    [Range(0, int.MaxValue, ErrorMessage = "Available quantity cannot be negative")]
    public int AvailableQuantity { get; set; }

    [Required]
    public InventoryStatus Status { get; set; }
}

public class BulkUpdateInventoryDto
{
    [Required]
    [MinLength(1, ErrorMessage = "At least one update item is required")]
    public List<BulkUpdateItemDto> Updates { get; set; } = new();
}

public class BulkUpdateItemDto
{
    [Required]
    public int Id { get; set; }

    [Required]
    [StringLength(100, MinimumLength = 1)]
    public string AssetType { get; set; } = string.Empty;

    [Required]
    [Range(1, int.MaxValue)]
    public int TotalQuantity { get; set; }

    [Required]
    [Range(0, int.MaxValue)]
    public int AvailableQuantity { get; set; }

    [Required]
    public InventoryStatus Status { get; set; }
}

public enum InventoryAction
{
    Add = 1,
    Remove = 2,
    Set = 3
}

public enum InventoryStatus
{
    Available = 1,
    LowStock = 2,
    OutOfStock = 3
}
