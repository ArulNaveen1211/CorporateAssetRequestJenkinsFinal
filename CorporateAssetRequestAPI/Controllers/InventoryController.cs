using CorporateAssetRequestAPI.DTOs;
using CorporateAssetRequestAPI.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CorporateAssetRequestAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class InventoryController : ControllerBase
{
    private readonly IInventoryService _inventoryService;
    private readonly ILogger<InventoryController> _logger;

    public InventoryController(IInventoryService inventoryService, ILogger<InventoryController> logger)
    {
        _inventoryService = inventoryService;
        _logger = logger;
    }

  
    [HttpGet]
    public async Task<ActionResult<IEnumerable<InventoryDto>>> GetInventory()
    {
        try
        {
            _logger.LogInformation("Getting all inventory items");
            var inventory = await _inventoryService.GetAllInventoryAsync();
            _logger.LogInformation("Retrieved {Count} inventory items", inventory?.Count() ?? 0);
            return Ok(inventory);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to retrieve inventory");
            return StatusCode(500, new { message = "Failed to retrieve inventory", error = ex.Message });
        }
    }

   
    [HttpGet("byname/{assetType}")]
    public async Task<ActionResult<InventoryDto>> GetInventoryByAssetType(string assetType)
    {
        try
        {
            _logger.LogInformation("Getting inventory for asset type: {AssetType}", assetType);
            var inventory = await _inventoryService.GetInventoryByAssetTypeAsync(assetType);
            if (inventory == null)
            {
                _logger.LogWarning("No inventory found for asset type: {AssetType}", assetType);
                return NotFound(new { message = $"No inventory found for asset type: {assetType}" });
            }

            return Ok(inventory);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to retrieve inventory item for asset type: {AssetType}", assetType);
            return StatusCode(500, new { message = "Failed to retrieve inventory item", error = ex.Message });
        }
    }
    [HttpGet("item/{id}")]
    public async Task<ActionResult<InventoryDto>> GetInventoryById(int id)
    {
        try
        {
            _logger.LogInformation("Getting inventory item by ID: {Id}", id);
            var inventory = await _inventoryService.GetInventoryByIdAsync(id);
            if (inventory == null)
            {
                _logger.LogWarning("No inventory found with ID: {Id}", id);
                return NotFound(new { message = $"No inventory found with ID: {id}" });
            }

            return Ok(inventory);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to retrieve inventory item with ID: {Id}", id);
            return StatusCode(500, new { message = "Failed to retrieve inventory item", error = ex.Message });
        }
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<InventoryDto>> CreateInventory([FromBody] CreateInventoryDto dto)
    {
        try
        {
            _logger.LogInformation("Creating new inventory item: {AssetType}", dto.AssetType);

            if (!ModelState.IsValid)
            {
                _logger.LogWarning("Invalid model state for create inventory");
                return BadRequest(ModelState);
            }

            var inventory = await _inventoryService.CreateInventoryAsync(dto);
            _logger.LogInformation("Successfully created inventory item with ID: {Id}", inventory.Id);
            return CreatedAtAction(nameof(GetInventoryById), new { id = inventory.Id }, inventory);
        }
        catch (ArgumentException ex)
        {
            _logger.LogWarning(ex, "Validation error creating inventory");
            return BadRequest(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to create inventory item");
            return StatusCode(500, new { message = "Failed to create inventory item", error = ex.Message });
        }
    }

    [HttpPost("legacy/{assetType}")]
    [Authorize(Roles = "AssetManager,Admin")]
    public async Task<ActionResult<InventoryDto>> CreateInventoryLegacy(string assetType, [FromQuery] int quantity)
    {
        try
        {
            _logger.LogInformation("Creating legacy inventory item: {AssetType} with quantity: {Quantity}", assetType, quantity);
            var inventory = await _inventoryService.CreateInventoryAsync(assetType, quantity);
            _logger.LogInformation("Successfully created legacy inventory item with ID: {Id}", inventory.Id);
            return CreatedAtAction(nameof(GetInventoryByAssetType), new { assetType }, inventory);
        }
        catch (ArgumentException ex)
        {
            _logger.LogWarning(ex, "Validation error creating legacy inventory");
            return BadRequest(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to create legacy inventory item");
            return StatusCode(500, new { message = "Failed to create inventory item", error = ex.Message });
        }
    }

    [HttpPut("byname/{assetType}")]
    [Authorize(Roles = "AssetManager,Admin")]
    public async Task<ActionResult<InventoryDto>> UpdateInventory(string assetType, [FromBody] UpdateInventoryDto dto)
    {
        try
        {
            _logger.LogInformation("Updating inventory for asset type: {AssetType}", assetType);
            var inventory = await _inventoryService.UpdateInventoryAsync(assetType, dto);
            _logger.LogInformation("Successfully updated inventory for asset type: {AssetType}", assetType);
            return Ok(inventory);
        }
        catch (ArgumentException ex)
        {
            _logger.LogWarning(ex, "Validation error updating inventory for asset type: {AssetType}", assetType);
            return BadRequest(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to update inventory for asset type: {AssetType}", assetType);
            return StatusCode(500, new { message = "Failed to update inventory", error = ex.Message });
        }
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<InventoryDto>> UpdateInventoryById(int id, [FromBody] UpdateInventoryByIdDto dto)
    {
        try
        {
            _logger.LogInformation("Updating inventory item by ID: {Id}", id);

            if (!ModelState.IsValid)
            {
                _logger.LogWarning("Invalid model state for update inventory by ID: {Id}", id);
                return BadRequest(ModelState);
            }

            var inventory = await _inventoryService.UpdateInventoryByIdAsync(id, dto);
            if (inventory == null)
            {
                _logger.LogWarning("No inventory found with ID: {Id} for update", id);
                return NotFound(new { message = $"No inventory found with ID: {id}" });
            }

            _logger.LogInformation("Successfully updated inventory item with ID: {Id}", id);
            return Ok(inventory);
        }
        catch (ArgumentException ex)
        {
            _logger.LogWarning(ex, "Validation error updating inventory by ID: {Id}", id);
            return BadRequest(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to update inventory item with ID: {Id}", id);
            return StatusCode(500, new { message = "Failed to update inventory item", error = ex.Message });
        }
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult> DeleteInventory(int id)
    {
        try
        {
            _logger.LogInformation("Deleting inventory item with ID: {Id}", id);
            var result = await _inventoryService.DeleteInventoryAsync(id);
            if (!result)
            {
                _logger.LogWarning("No inventory found with ID: {Id} for deletion", id);
                return NotFound(new { message = $"No inventory found with ID: {id}" });
            }

            _logger.LogInformation("Successfully deleted inventory item with ID: {Id}", id);
            return Ok(new { message = "Inventory item deleted successfully", id });
        }
        catch (InvalidOperationException ex)
        {
            _logger.LogWarning(ex, "Invalid operation deleting inventory with ID: {Id}", id);
            return BadRequest(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to delete inventory item with ID: {Id}", id);
            return StatusCode(500, new { message = "Failed to delete inventory item", error = ex.Message });
        }
    }

    [HttpGet("low-stock")]
    [Authorize(Roles = "AssetManager,Admin")]
    public async Task<ActionResult<IEnumerable<InventoryDto>>> GetLowStockItems()
    {
        try
        {
            _logger.LogInformation("Getting low stock items");
            var items = await _inventoryService.GetLowStockItemsAsync();
            _logger.LogInformation("Retrieved {Count} low stock items", items?.Count() ?? 0);
            return Ok(items);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to retrieve low stock items");
            return StatusCode(500, new { message = "Failed to retrieve low stock items", error = ex.Message });
        }
    }

    
    [HttpPut("bulk-update")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult> BulkUpdateInventory([FromBody] BulkUpdateInventoryDto dto)
    {
        try
        {
            _logger.LogInformation("Bulk updating {Count} inventory items", dto.Updates?.Count ?? 0);

            if (!ModelState.IsValid)
            {
                _logger.LogWarning("Invalid model state for bulk update inventory");
                return BadRequest(ModelState);
            }

            await _inventoryService.BulkUpdateInventoryAsync(dto.Updates);
            _logger.LogInformation("Successfully bulk updated {Count} inventory items", dto.Updates.Count);
            return Ok(new { message = $"Successfully updated {dto.Updates.Count} inventory items" });
        }
        catch (ArgumentException ex)
        {
            _logger.LogWarning(ex, "Validation error bulk updating inventory");
            return BadRequest(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to bulk update inventory");
            return StatusCode(500, new { message = "Failed to bulk update inventory", error = ex.Message });
        }
    }
}
