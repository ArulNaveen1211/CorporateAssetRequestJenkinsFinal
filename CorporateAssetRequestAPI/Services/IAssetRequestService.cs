using CorporateAssetRequestAPI.DTOs;

namespace CorporateAssetRequestAPI.Services;

public interface IAssetRequestService
{
    
    Task<AssetRequestDto> CreateRequestAsync(string employeeId, CreateAssetRequestDto createDto);
    Task<IEnumerable<AssetRequestDto>> GetRequestsByEmployeeAsync(string employeeId);
    Task<IEnumerable<AssetRequestDto>> GetAllRequestsAsync();
    Task<IEnumerable<AssetRequestDto>> GetPendingRequestsAsync();
    Task<IEnumerable<AssetRequestDto>> GetEscalatedRequestsAsync();
    Task<AssetRequestDto?> GetRequestByIdAsync(int id);
    
    
    Task<AssetRequestDto> DepartmentHeadApproveRejectAsync(int id, string departmentHeadId, ApproveRejectRequestDto dto);
    Task<AssetRequestDto> AssetManagerApproveRejectAsync(int id, string assetManagerId, ApproveRejectRequestDto dto);
    
    Task<AssetRequestDto> AllocateAssetAsync(int id, string managerId, AllocateAssetDto dto);
    
    
    Task<IEnumerable<AssetRequestDto>> GetEscalatedRequestsByDepartmentAsync(string department);
    Task<string?> GetRequestEmployeeDepartmentAsync(int requestId);
    Task<bool> ValidateDepartmentAccessAsync(int requestId, string userDepartment, string userRole);
    
    
    Task<bool> RevertInventoryAllocationAsync(int requestId, string userId);
    Task<bool> RevertInventoryAllocationWithTransactionAsync(int requestId, string userId);
    
   
    Task<bool> DeleteRequestAsync(int id);
    
   
    Task<bool> IsDepartmentAuthorizedAsync(int requestId, string department, string role);
    Task<IEnumerable<AssetRequestDto>> GetRequestsByDepartmentAsync(string department);
    Task<IEnumerable<AssetRequestDto>> GetRequestsByStatusAndDepartmentAsync(int status, string department);
}
