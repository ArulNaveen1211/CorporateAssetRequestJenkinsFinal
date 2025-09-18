using System.ComponentModel.DataAnnotations;
using CorporateAssetRequestAPI.DTOs;

namespace CorporateAssetRequestAPI.Models;

public class Inventory
{
    public int Id { get; set; }

    [Required]
    [MaxLength(100)]
    public string AssetType { get; set; } = string.Empty;

    [Required]
    public int TotalQuantity { get; set; }

    [Required]
    public int AvailableQuantity { get; set; }

    public DateTime LastUpdated { get; set; } = DateTime.UtcNow;

    public InventoryStatus Status => 
        AvailableQuantity == 0 ? InventoryStatus.OutOfStock :
        AvailableQuantity <= (TotalQuantity * 0.2) ? InventoryStatus.LowStock : 
        InventoryStatus.Available;
}


