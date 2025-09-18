using CorporateAssetRequestAPI.DTOs;
using CorporateAssetRequestAPI.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace CorporateAssetRequestAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class AssetRequestController : ControllerBase
{
    private readonly IAssetRequestService _assetRequestService;
    private readonly IAuthorizationService _authorizationService;
    private readonly ILogger<AssetRequestController> _logger;

    public AssetRequestController(
        IAssetRequestService assetRequestService,
        IAuthorizationService authorizationService,
        ILogger<AssetRequestController> logger)
    {
        _assetRequestService = assetRequestService;
        _authorizationService = authorizationService;
        _logger = logger;
    }

    
    [HttpPost]
    [Authorize(Policy = "EmployeeAccess")]
    public async Task<ActionResult<AssetRequestDto>> CreateRequest(CreateAssetRequestDto dto)
    {
       
        if (dto.PreferredDeliveryDate.Date < DateTime.Today)
            return BadRequest("Preferred delivery date must be today or later");

        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var userDepartment = User.FindFirst("department")?.Value;
        
        try
        {
            var request = await _assetRequestService.CreateRequestAsync(userId, dto);
            
            _logger.LogInformation("Asset request created successfully. ID: {RequestId}, Department: {Department}, Urgency: {Urgency}", 
                request.Id, userDepartment, dto.Urgency);
            
            return CreatedAtAction(nameof(GetRequest), new { id = request.Id }, request);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating asset request for user {UserId}", userId);
            return BadRequest(ex.Message);
        }
    }

   
    [HttpGet("{id}")]
    public async Task<ActionResult<AssetRequestDto>> GetRequest(int id)
    {
        var request = await _assetRequestService.GetRequestByIdAsync(id);
        if (request == null)
            return NotFound();

        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var userRoles = User.FindAll(ClaimTypes.Role).Select(c => c.Value).ToList();
        var userDepartment = User.FindFirst("department")?.Value;
        
        
        if (request.EmployeeId == userId)
            return Ok(request);
        
       
        if (userRoles.Any(r => r is "Admin" or "AssetManager"))
            return Ok(request);
    
        if (userRoles.Contains("DepartmentHead") && request.Department == userDepartment)
            return Ok(request);

        return Forbid($"Access denied: You can only view requests from your department ({userDepartment})");
    }

    
    [HttpGet("my-requests")]
    [Authorize(Policy = "EmployeeAccess")]
    public async Task<ActionResult<IEnumerable<AssetRequestDto>>> GetMyRequests()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var requests = await _assetRequestService.GetRequestsByEmployeeAsync(userId);
        
        return Ok(requests);
    }

   
    [HttpGet("all")]
    [Authorize(Policy = "AssetManagerAccess")]
    public async Task<ActionResult<IEnumerable<AssetRequestDto>>> GetAllRequests()
    {
        try
        {
            var requests = await _assetRequestService.GetAllRequestsAsync();
            return Ok(requests);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting all requests");
            return StatusCode(500, "Internal server error");
        }
    }

   
    [HttpGet("pending")]
    [Authorize(Policy = "AssetManagerAccess")]
    public async Task<ActionResult<IEnumerable<AssetRequestDto>>> GetPendingRequests()
    {
        try
        {
            var requests = await _assetRequestService.GetPendingRequestsAsync();
            return Ok(requests);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting pending requests");
            return StatusCode(500, "Internal server error");
        }
    }

    
    [HttpGet("escalated")]
    [Authorize(Policy = "DepartmentBasedAccess")]
    public async Task<ActionResult<IEnumerable<AssetRequestDto>>> GetEscalatedRequests()
    {
        try
        {
            var userRole = User.FindFirst(ClaimTypes.Role)?.Value;
            var userDepartment = User.FindFirst("department")?.Value;
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
            
            IEnumerable<AssetRequestDto> requests;

            if (userRole == "AssetManager" || userRole == "Admin")
            {
               
                requests = await _assetRequestService.GetEscalatedRequestsAsync();
                _logger.LogInformation("Asset Manager {UserId} accessed all escalated requests. Count: {Count}", 
                    userId, requests.Count());
            }
            else if (userRole == "DepartmentHead")
            {
              
                requests = await _assetRequestService.GetEscalatedRequestsByDepartmentAsync(userDepartment!);
                _logger.LogInformation("Department Head {UserId} accessed {Department} escalated requests. Count: {Count}", 
                    userId, userDepartment, requests.Count());
            }
            else
            {
                return Forbid("Access denied: Insufficient permissions for high urgency requests");
            }

            return Ok(requests);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting escalated requests");
            return StatusCode(500, $"Internal server error: {ex.Message}");
        }
    }

   
    [HttpGet("department/{department}")]
    [Authorize(Policy = "AssetManagerAccess")]
    public async Task<ActionResult<IEnumerable<AssetRequestDto>>> GetRequestsByDepartment(string department)
    {
        try
        {
            var requests = await _assetRequestService.GetRequestsByDepartmentAsync(department);
            return Ok(requests);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting requests for department {Department}", department);
            return StatusCode(500, "Internal server error");
        }
    }

    
    [HttpPut("{id}/department-head-approve-reject")]
    [Authorize(Policy = "DepartmentRestrictedApproval")]
    public async Task<ActionResult<AssetRequestDto>> DepartmentHeadApproveReject(int id, ApproveRejectRequestDto dto)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var userRole = User.FindFirst(ClaimTypes.Role)?.Value;
        var userDepartment = User.FindFirst("department")?.Value;
        
        try
        {
            
            if (userRole == "DepartmentHead")
            {
               
                var isAuthorized = await _assetRequestService.ValidateDepartmentAccessAsync(id, userDepartment!, userRole);
                if (!isAuthorized)
                {
                    var requestDepartment = await _assetRequestService.GetRequestEmployeeDepartmentAsync(id);
                    _logger.LogWarning("Department Head {UserId} attempted to access request {RequestId} from {RequestDept}, but they are from {UserDept}", 
                        userId, id, requestDepartment, userDepartment);
                    
                    return Forbid($"Access denied: You can only approve requests from the {userDepartment} department. " +
                                 $"This request is from the {requestDepartment} department.");
                }
            }
            
            var result = await _assetRequestService.DepartmentHeadApproveRejectAsync(id, userId, dto);
            
            var action = dto.IsApproved ? "approved" : "rejected";
            _logger.LogInformation("Department Head {UserId} {Action} request {RequestId}", userId, action, id);
            
            return Ok(result);
        }
        catch (UnauthorizedAccessException ex)
        {
            _logger.LogWarning(ex, "Unauthorized department access attempt by {UserId} for request {RequestId}", userId, id);
            return Forbid(ex.Message);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error processing department head approval for request {RequestId}", id);
            return StatusCode(500, $"Error processing department head approval: {ex.Message}");
        }
    }

   
    [HttpPut("{id}/asset-manager-approve-reject")]
    [Authorize(Policy = "AssetManagerAccess")]
    public async Task<ActionResult<AssetRequestDto>> AssetManagerApproveReject(int id, ApproveRejectRequestDto dto)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        
        try
        {
            var result = await _assetRequestService.AssetManagerApproveRejectAsync(id, userId, dto);
            
            var action = dto.IsApproved ? "approved" : "rejected";
            _logger.LogInformation("Asset Manager {UserId} {Action} request {RequestId}", userId, action, id);
            
            return Ok(result);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error processing asset manager approval for request {RequestId}", id);
            return StatusCode(500, "Error processing approval");
        }
    }

 
    [HttpPost("{id}/revert-inventory")]
    [Authorize(Policy = "AssetManagerAccess")]
    public async Task<IActionResult> RevertInventoryAllocation(int id)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        
        try
        {
            var success = await _assetRequestService.RevertInventoryAllocationAsync(id, userId);
            if (!success)
                return BadRequest("Unable to revert inventory allocation. Request may not be in approved state.");
            
            _logger.LogInformation("Inventory allocation reverted for request {RequestId} by {UserId}", id, userId);
            return Ok(new { message = "Inventory allocation reverted successfully" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error reverting inventory allocation for request {RequestId}", id);
            return StatusCode(500, "Error reverting inventory allocation");
        }
    }

 
    [HttpPut("{id}/allocate")]
    [Authorize(Policy = "AssetManagerAccess")]
    public async Task<ActionResult<AssetRequestDto>> AllocateAsset(int id, AllocateAssetDto dto)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        
        try
        {
            var request = await _assetRequestService.AllocateAssetAsync(id, userId, dto);
            
            _logger.LogInformation("Asset allocated for request {RequestId} by {UserId}. Asset: {AssetId}", 
                id, userId, dto.AssetId);
            
            return Ok(request);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error allocating asset for request {RequestId}", id);
            return StatusCode(500, "Error allocating asset");
        }
    }

    
    [HttpGet("{id}/check-department-access")]
    public async Task<ActionResult<bool>> CheckDepartmentAccess(int id)
    {
        var userRole = User.FindFirst(ClaimTypes.Role)?.Value;
        var userDepartment = User.FindFirst("department")?.Value;
        
        try
        {
            if (userRole == "AssetManager" || userRole == "Admin")
                return Ok(true);
                
            if (userRole == "DepartmentHead")
            {
                var isAuthorized = await _assetRequestService.IsDepartmentAuthorizedAsync(id, userDepartment!, userRole);
                return Ok(isAuthorized);
            }
            
            return Ok(false);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error checking department access for request {RequestId}", id);
            return Ok(false);
        }
    }

   
    [HttpDelete("{id}")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> DeleteRequest(int id)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        
        try
        {
            var success = await _assetRequestService.DeleteRequestAsync(id);
            if (!success)
                return NotFound();

            _logger.LogWarning("Asset request {RequestId} deleted by admin {UserId}", id, userId);
            return NoContent();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting request {RequestId}", id);
            return StatusCode(500, "Error deleting request");
        }
    }

  
    [HttpGet("status/{status}/department/{department}")]
    [Authorize(Policy = "AssetManagerAccess")]
    public async Task<ActionResult<IEnumerable<AssetRequestDto>>> GetRequestsByStatusAndDepartment(int status, string department)
    {
        try
        {
            var requests = await _assetRequestService.GetRequestsByStatusAndDepartmentAsync(status, department);
            return Ok(requests);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting requests for status {Status} and department {Department}", status, department);
            return StatusCode(500, "Internal server error");
        }
    }
}
