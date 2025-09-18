using CorporateAssetRequestAPI.Data;
using CorporateAssetRequestAPI.DTOs;
using CorporateAssetRequestAPI.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace CorporateAssetRequestAPI.Services;

public class AssetRequestService : IAssetRequestService
{
    private readonly ApplicationDbContext _context;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly IEmailService _emailService;
    private readonly IAuditService _auditService;
    private readonly ILogger<AssetRequestService> _logger;

    public AssetRequestService(
        ApplicationDbContext context,
        UserManager<ApplicationUser> userManager,
        IEmailService emailService,
        IAuditService auditService,
        ILogger<AssetRequestService> logger)
    {
        _context = context;
        _userManager = userManager;
        _emailService = emailService;
        _auditService = auditService;
        _logger = logger;
    }

    public async Task<AssetRequestDto> CreateRequestAsync(string employeeId, CreateAssetRequestDto createDto)
    {
        var employee = await _userManager.FindByIdAsync(employeeId);
        if (employee == null)
            throw new ArgumentException("Employee not found");

        if (createDto.Quantity != 1)
        {
            throw new ArgumentException("Policy violation: Only one asset can be requested per submission. Please create separate requests for additional assets.");
        }

        var request = new AssetRequest
        {
            EmployeeId = employeeId,
            AssetType = createDto.AssetType,
            Quantity = 1, 
            Justification = createDto.Justification,
            Urgency = createDto.Urgency,
            PreferredDeliveryDate = createDto.PreferredDeliveryDate,
            Status = RequestStatus.Pending,
            CreatedAt = DateTime.Now,
            UpdatedAt = DateTime.Now
        };

        _context.AssetRequests.Add(request);
        await _context.SaveChangesAsync();

        await _auditService.LogActionAsync(employeeId, "CREATE_SINGLE_ASSET_REQUEST", "AssetRequest", request.Id.ToString(),
            null, new { AssetType = request.AssetType, Quantity = 1, Policy = "OneAssetPerRequest", Department = employee.Department });

        if (request.Urgency == UrgencyLevel.High)
        {
      
            var departmentHeads = await _userManager.GetUsersInRoleAsync("DepartmentHead");
            var departmentHead = departmentHeads.FirstOrDefault(h => h.Department == employee.Department);
            
            if (departmentHead != null)
            {
                await _emailService.SendEmailAsync(departmentHead.Email!, 
                    $"High Priority Single Asset Request from {employee.Department} Department", 
                    $"A high priority request for 1x {request.AssetType} (#{request.Id}) has been submitted by {employee.FirstName} {employee.LastName} from your {employee.Department} department and requires your approval.");
                
                await _auditService.LogActionAsync(employeeId, "HIGH_URGENCY_ROUTED_TO_DEPT_HEAD", "AssetRequest", request.Id.ToString(),
                    null, new { RoutedTo = departmentHead.Email, Department = employee.Department });
            }
        }
        else
        {
            var assetManagers = await _userManager.GetUsersInRoleAsync("AssetManager");
            foreach (var manager in assetManagers)
            {
                await _emailService.SendEmailAsync(manager.Email!, 
                    "New Single Asset Request Submitted", 
                    $"A new request for 1x {request.AssetType} (#{request.Id}) has been submitted by {employee.FirstName} {employee.LastName} from {employee.Department} department for your review.");
            }
        }

        return MapToDto(request, employee);
    }

    public async Task<IEnumerable<AssetRequestDto>> GetRequestsByEmployeeAsync(string employeeId)
    {
        var requests = await _context.AssetRequests
            .Where(r => r.EmployeeId == employeeId)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        var employee = await _userManager.FindByIdAsync(employeeId);
        return requests.Select(r => MapToDto(r, employee)).ToList();
    }

    public async Task<IEnumerable<AssetRequestDto>> GetAllRequestsAsync()
    {
        var requests = await _context.AssetRequests
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        var result = new List<AssetRequestDto>();
        foreach (var request in requests)
        {
            var employee = await _userManager.FindByIdAsync(request.EmployeeId);
            result.Add(MapToDto(request, employee));
        }

        return result;
    }

    public async Task<IEnumerable<AssetRequestDto>> GetPendingRequestsAsync()
    {
        var requests = await _context.AssetRequests
            .Where(r => r.Status == RequestStatus.Pending || r.Status == RequestStatus.DepartmentHeadApproved)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        var result = new List<AssetRequestDto>();
        foreach (var request in requests)
        {
            var employee = await _userManager.FindByIdAsync(request.EmployeeId);
            result.Add(MapToDto(request, employee));
        }

        return result;
    }

    public async Task<IEnumerable<AssetRequestDto>> GetEscalatedRequestsAsync()
    {
        var requests = await _context.AssetRequests
            .Where(r => r.Status == RequestStatus.Pending && r.Urgency == UrgencyLevel.High)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        var result = new List<AssetRequestDto>();
        foreach (var request in requests)
        {
            var employee = await _userManager.FindByIdAsync(request.EmployeeId);
            result.Add(MapToDto(request, employee));
        }

        return result;
    }

    public async Task<IEnumerable<AssetRequestDto>> GetEscalatedRequestsByDepartmentAsync(string department)
    {
        try
        {
            var requests = await _context.AssetRequests
                .Where(r => r.Status == RequestStatus.Pending && 
                           r.Urgency == UrgencyLevel.High)
                .ToListAsync();

            var result = new List<AssetRequestDto>();
            foreach (var request in requests)
            {
                var employee = await _userManager.FindByIdAsync(request.EmployeeId);

                if (employee?.Department == department)
                {
                    result.Add(MapToDto(request, employee));
                }
            }

            await _auditService.LogActionAsync("SYSTEM", "DEPARTMENT_FILTERED_ESCALATED_REQUESTS", 
                "Department", department, null, new { RequestCount = result.Count, Department = department });

            return result.OrderByDescending(r => r.CreatedAt);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting escalated requests for department {Department}", department);
            throw;
        }
    }

    public async Task<string?> GetRequestEmployeeDepartmentAsync(int requestId)
    {
        try
        {
            var request = await _context.AssetRequests.FindAsync(requestId);
            if (request == null) return null;

            var employee = await _userManager.FindByIdAsync(request.EmployeeId);
            return employee?.Department;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting employee department for request {RequestId}", requestId);
            throw;
        }
    }

    public async Task<bool> ValidateDepartmentAccessAsync(int requestId, string userDepartment, string userRole)
    {
        try
        {
            
            if (userRole == "AssetManager" || userRole == "Admin")
                return true;

            if (userRole == "DepartmentHead")
            {
                var requestDepartment = await GetRequestEmployeeDepartmentAsync(requestId);
                return requestDepartment == userDepartment;
            }

            return false;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error validating department access for request {RequestId}", requestId);
            return false;
        }
    }

    public async Task<AssetRequestDto?> GetRequestByIdAsync(int id)
    {
        var request = await _context.AssetRequests.FindAsync(id);
        if (request == null) return null;

        var employee = await _userManager.FindByIdAsync(request.EmployeeId);
        return MapToDto(request, employee);
    }

    public async Task<AssetRequestDto> DepartmentHeadApproveRejectAsync(int id, string departmentHeadId, ApproveRejectRequestDto dto)
    {
        var request = await _context.AssetRequests.FindAsync(id);
        if (request == null)
            throw new ArgumentException("Request not found");

        if (request.Status != RequestStatus.Pending)
            throw new ArgumentException("Request is not in pending status");

        var departmentHead = await _userManager.FindByIdAsync(departmentHeadId);
        var employee = await _userManager.FindByIdAsync(request.EmployeeId);

        if (departmentHead?.Department != employee?.Department)
        {
            await _auditService.LogActionAsync(departmentHeadId, "UNAUTHORIZED_DEPARTMENT_ACCESS_ATTEMPT", 
                "AssetRequest", id.ToString(), null, new { 
                    DepartmentHeadDept = departmentHead?.Department, 
                    EmployeeDept = employee?.Department 
                });
            
            throw new UnauthorizedAccessException($"Access denied: You can only approve requests from the {departmentHead?.Department} department. " +
                                                 $"This request is from the {employee?.Department} department.");
        }

        if (dto.IsApproved)
        {
            
            request.Status = RequestStatus.DepartmentHeadApproved;
            request.DepartmentHeadApprovedBy = departmentHeadId;
            request.DepartmentHeadApprovedAt = DateTime.Now;
            request.DepartmentHeadComments = dto.Comments;
            request.UpdatedAt = DateTime.Now;

            await _context.SaveChangesAsync();

            var assetManagers = await _userManager.GetUsersInRoleAsync("AssetManager");
            foreach (var manager in assetManagers)
            {
                await _emailService.SendEmailAsync(manager.Email!, 
                    "High Priority Single Asset Request Approved - Action Required", 
                    $"Request #{request.Id} for 1x {request.AssetType} from {employee?.Department} department has been approved by Department Head and requires your allocation.");
            }

            await _auditService.LogActionAsync(departmentHeadId, "DEPT_HEAD_APPROVE", "AssetRequest", request.Id.ToString(),
                null, new { Department = employee?.Department, ApprovedBy = departmentHead?.Email });
        }
        else
        {
 
            request.Status = RequestStatus.Rejected;
            request.Comments = dto.Comments;
            request.ApprovedBy = departmentHeadId;
            request.ApprovedAt = DateTime.Now;
            request.UpdatedAt = DateTime.Now;

            await _context.SaveChangesAsync();

            await _emailService.SendRequestStatusNotificationAsync(
                employee!.Email!, request.Id.ToString(), "rejected", dto.Comments);

            await _auditService.LogActionAsync(departmentHeadId, "DEPT_HEAD_REJECT", "AssetRequest", request.Id.ToString(),
                null, new { Department = employee?.Department, RejectedBy = departmentHead?.Email });
        }

        return MapToDto(request, employee);
    }
    public async Task<AssetRequestDto> AssetManagerApproveRejectAsync(int id, string assetManagerId, ApproveRejectRequestDto dto)
    {
        var request = await _context.AssetRequests.FindAsync(id);
        if (request == null)
            throw new ArgumentException("Request not found");

        if (request.Status != RequestStatus.Pending && request.Status != RequestStatus.DepartmentHeadApproved)
            throw new ArgumentException("Request is not available for Asset Manager approval");

        var assetManager = await _userManager.FindByIdAsync(assetManagerId);
        var employee = await _userManager.FindByIdAsync(request.EmployeeId);

        if (dto.IsApproved)
        {
            _logger.LogInformation("Asset Manager approving single asset request {RequestId} for 1x {AssetType} from {Department} department", 
                id, request.AssetType, employee?.Department);

            var inventory = await _context.Inventories
                .FirstOrDefaultAsync(i => i.AssetType.ToLower() == request.AssetType.ToLower());

            if (inventory == null)
            {
                throw new InvalidOperationException($"No inventory found for asset type: {request.AssetType}");
            }

            if (inventory.AvailableQuantity < 1)
            {
                throw new InvalidOperationException(
                    $"Insufficient inventory. Available: {inventory.AvailableQuantity}, Requested: 1 (Single Asset Policy)");
            }

            var oldAvailableQty = inventory.AvailableQuantity;
            inventory.AvailableQuantity -= 1;
            inventory.LastUpdated = DateTime.Now;

            request.Status = RequestStatus.AssetManagerApproved;
            request.Comments = dto.Comments ?? "Approved by Asset Manager - 1 asset allocated";
            request.ApprovedBy = assetManagerId;
            request.ApprovedAt = DateTime.Now;
            request.UpdatedAt = DateTime.Now;

            await _context.SaveChangesAsync();

            await _auditService.LogActionAsync(
                assetManagerId,
                "SINGLE_ASSET_INVENTORY_REDUCED",
                "Inventory",
                inventory.Id.ToString(),
                new { 
                    AssetType = inventory.AssetType,
                    OldAvailableQuantity = oldAvailableQty,
                    RequestId = request.Id,
                    QuantityReduced = 1,
                    Policy = "OneAssetPerRequest",
                    Department = employee?.Department,
                    ApprovedBy = assetManager?.Email ?? assetManagerId
                },
                new { 
                    AssetType = inventory.AssetType,
                    NewAvailableQuantity = inventory.AvailableQuantity,
                    RequestId = request.Id,
                    QuantityReduced = 1,
                    Policy = "OneAssetPerRequest",
                    Department = employee?.Department,
                    ApprovedBy = assetManager?.Email ?? assetManagerId
                }
            );
        }
        else
        {
           
            request.Status = RequestStatus.Rejected;
            request.Comments = dto.Comments ?? "Rejected by Asset Manager";
            request.ApprovedBy = assetManagerId;
            request.ApprovedAt = DateTime.Now;
            request.UpdatedAt = DateTime.Now;

            await _context.SaveChangesAsync();
        }

      
        var statusText = dto.IsApproved ? "approved and allocated" : "rejected";
        await _emailService.SendRequestStatusNotificationAsync(
            employee!.Email!, request.Id.ToString(), statusText, request.Comments);

        await _auditService.LogActionAsync(assetManagerId, 
            dto.IsApproved ? "SINGLE_ASSET_APPROVED" : "SINGLE_ASSET_REJECTED", 
            "AssetRequest", request.Id.ToString(),
            new { OldStatus = "Pending", Policy = "OneAssetPerRequest", Department = employee?.Department },
            new { NewStatus = request.Status, Comments = request.Comments, Policy = "OneAssetPerRequest", Department = employee?.Department });

        return MapToDto(request, employee);
    }

   
    public async Task<bool> RevertInventoryAllocationAsync(int requestId, string userId)
    {
        using var transaction = await _context.Database.BeginTransactionAsync();
        
        try
        {
            var request = await _context.AssetRequests.FindAsync(requestId);
            if (request == null || request.Status != RequestStatus.AssetManagerApproved)
            {
                return false;
            }

            var employee = await _userManager.FindByIdAsync(request.EmployeeId);
            var inventory = await _context.Inventories
                .FirstOrDefaultAsync(i => i.AssetType.ToLower() == request.AssetType.ToLower());

            if (inventory != null)
            {
          
                var oldAvailableQty = inventory.AvailableQuantity;
                inventory.AvailableQuantity += 1;
                inventory.LastUpdated = DateTime.Now;

                request.Status = RequestStatus.Pending;
                request.Comments = "Single asset allocation reverted - inventory restored";
                request.UpdatedAt = DateTime.Now;

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                await _auditService.LogActionAsync(
                    userId,
                    "SINGLE_ASSET_INVENTORY_RESTORED",
                    "Inventory",
                    inventory.Id.ToString(),
                    new { 
                        OldAvailableQuantity = oldAvailableQty,
                        RequestId = requestId,
                        RestoredQuantity = 1,
                        Policy = "OneAssetPerRequest",
                        Department = employee?.Department
                    },
                    new { 
                        NewAvailableQuantity = inventory.AvailableQuantity,
                        RequestId = requestId,
                        RestoredQuantity = 1,
                        Policy = "OneAssetPerRequest",
                        Department = employee?.Department
                    }
                );

                return true;
            }

            await transaction.RollbackAsync();
            return false;
        }
        catch (Exception ex)
        {
            await transaction.RollbackAsync();
            _logger.LogError(ex, "Failed to revert single asset inventory allocation for request {RequestId}", requestId);
            throw;
        }
    }


    public async Task<bool> RevertInventoryAllocationWithTransactionAsync(int requestId, string userId)
    {
        using var transaction = await _context.Database.BeginTransactionAsync();
        
        try
        {
          
            await transaction.CreateSavepointAsync("BeforeInventoryRevert");

            var request = await _context.AssetRequests.FindAsync(requestId);
            if (request == null || request.Status != RequestStatus.AssetManagerApproved)
            {
                await transaction.RollbackToSavepointAsync("BeforeInventoryRevert");
                return false;
            }

            var employee = await _userManager.FindByIdAsync(request.EmployeeId);
            var inventory = await _context.Inventories
                .FirstOrDefaultAsync(i => i.AssetType.ToLower() == request.AssetType.ToLower());

            if (inventory != null)
            {
                
                var oldAvailableQty = inventory.AvailableQuantity;
                inventory.AvailableQuantity += 1; // Always restore 1 unit for single asset policy
                inventory.LastUpdated = DateTime.Now;
                
                request.Status = RequestStatus.Pending; // Revert to pending
                request.Comments = "Single asset allocation reverted with advanced transaction rollback";
                request.UpdatedAt = DateTime.Now;

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                await _auditService.LogActionAsync(userId, "ATOMIC_INVENTORY_ROLLBACK", 
                    "AssetRequest", requestId.ToString(),
                    new { 
                        OldAvailableQuantity = oldAvailableQty,
                        RequestId = requestId,
                        RestoredQuantity = 1,
                        Policy = "OneAssetPerRequest",
                        Department = employee?.Department
                    },
                    new { 
                        NewAvailableQuantity = inventory.AvailableQuantity,
                        RequestId = requestId,
                        RestoredQuantity = 1,
                        Policy = "OneAssetPerRequest",
                        Department = employee?.Department
                    });

                _logger.LogInformation("Advanced rollback completed for request {RequestId}: {AssetType} restored from {OldQty} to {NewQty}", 
                    requestId, request.AssetType, oldAvailableQty, inventory.AvailableQuantity);

                return true;
            }

            await transaction.RollbackToSavepointAsync("BeforeInventoryRevert");
            return false;
        }
        catch (Exception ex)
        {
            await transaction.RollbackAsync();
            _logger.LogError(ex, "Error in advanced inventory rollback for request {RequestId}", requestId);
            throw;
        }
    }

   
    public async Task<bool> IsDepartmentAuthorizedAsync(int requestId, string department, string role)
    {
        try
        {
            
            if (role == "AssetManager" || role == "Admin")
                return true;

            if (role == "DepartmentHead")
            {
                var requestDepartment = await GetRequestEmployeeDepartmentAsync(requestId);
                var isAuthorized = requestDepartment == department;
                
                
                await _auditService.LogActionAsync("SYSTEM", "DEPARTMENT_AUTHORIZATION_CHECK", 
                    "AssetRequest", requestId.ToString(),
                    null, new { 
                        RequestDepartment = requestDepartment, 
                        UserDepartment = department, 
                        UserRole = role,
                        IsAuthorized = isAuthorized
                    });
                
                return isAuthorized;
            }

            return false;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error checking department authorization for request {RequestId}", requestId);
            return false;
        }
    }

    public async Task<IEnumerable<AssetRequestDto>> GetRequestsByDepartmentAsync(string department)
    {
        try
        {
            var requests = await _context.AssetRequests
                .OrderByDescending(r => r.CreatedAt)
                .ToListAsync();

            var result = new List<AssetRequestDto>();
            foreach (var request in requests)
            {
                var employee = await _userManager.FindByIdAsync(request.EmployeeId);
                
               
                if (employee?.Department == department)
                {
                    result.Add(MapToDto(request, employee));
                }
            }

            await _auditService.LogActionAsync("SYSTEM", "GET_REQUESTS_BY_DEPARTMENT", 
                "Department", department, null, new { 
                    Department = department, 
                    RequestCount = result.Count 
                });

            return result;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting requests for department {Department}", department);
            throw;
        }
    }

    public async Task<IEnumerable<AssetRequestDto>> GetRequestsByStatusAndDepartmentAsync(int status, string department)
    {
        try
        {
            var requests = await _context.AssetRequests
                .Where(r => (int)r.Status == status)
                .OrderByDescending(r => r.CreatedAt)
                .ToListAsync();

            var result = new List<AssetRequestDto>();
            foreach (var request in requests)
            {
                var employee = await _userManager.FindByIdAsync(request.EmployeeId);
            
                if (employee?.Department == department)
                {
                    result.Add(MapToDto(request, employee));
                }
            }

            await _auditService.LogActionAsync("SYSTEM", "GET_REQUESTS_BY_STATUS_AND_DEPARTMENT", 
                "Department", department, null, new { 
                    Department = department, 
                    Status = status,
                    RequestCount = result.Count 
                });

            return result;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting requests for department {Department} with status {Status}", department, status);
            throw;
        }
    }

    public async Task<AssetRequestDto> AllocateAssetAsync(int id, string managerId, AllocateAssetDto dto)
    {
        var request = await _context.AssetRequests.FindAsync(id);
        if (request == null)
            throw new ArgumentException("Request not found");

        if (request.Status != RequestStatus.AssetManagerApproved)
            throw new ArgumentException("Request must be approved by Asset Manager before allocation");

        var employee = await _userManager.FindByIdAsync(request.EmployeeId);

        request.Status = RequestStatus.Allocated;
        request.AllocatedAssetId = dto.AssetId;
        request.UpdatedAt = DateTime.Now;

        await _context.SaveChangesAsync();

        await _emailService.SendRequestStatusNotificationAsync(
            employee!.Email!, 
            request.Id.ToString(), 
            "allocated",
            $"Asset {dto.AssetId} (1x {request.AssetType}) has been allocated and will be delivered on {dto.DeliveryDate:yyyy-MM-dd}");

        await _auditService.LogActionAsync(managerId, "ALLOCATE_SINGLE_ASSET", "AssetRequest", request.Id.ToString(),
            null, new { AssetId = dto.AssetId, AssetType = request.AssetType, Quantity = 1, Department = employee?.Department });

        return MapToDto(request, employee);
    }

    public async Task<bool> DeleteRequestAsync(int id)
    {
        var request = await _context.AssetRequests.FindAsync(id);
        if (request == null) return false;

        _context.AssetRequests.Remove(request);
        await _context.SaveChangesAsync();

        return true;
    }


    private static AssetRequestDto MapToDto(AssetRequest request, ApplicationUser? employee)
    {
        return new AssetRequestDto
        {
            Id = request.Id,
            EmployeeId = request.EmployeeId,
            EmployeeName = employee != null ? $"{employee.FirstName} {employee.LastName}" : "Unknown",
            AssetType = request.AssetType,
            Quantity = request.Quantity,
            Justification = request.Justification,
            Urgency = request.Urgency,
            Status = request.Status,
            PreferredDeliveryDate = request.PreferredDeliveryDate,
            CreatedAt = request.CreatedAt,
            UpdatedAt = request.UpdatedAt,
            Comments = request.Comments,
            ApprovedBy = request.ApprovedBy,
            ApprovedAt = request.ApprovedAt,
            AllocatedAssetId = request.AllocatedAssetId,
            DeliveredAt = request.DeliveredAt,
            Department = employee?.Department ?? "Unknown", 
            DepartmentHeadComments = request.DepartmentHeadComments,
            DepartmentHeadApprovedBy = request.DepartmentHeadApprovedBy,
            DepartmentHeadApprovedAt = request.DepartmentHeadApprovedAt
        };
    }
}
