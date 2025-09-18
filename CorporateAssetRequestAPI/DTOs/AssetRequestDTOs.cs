using CorporateAssetRequestAPI.Models;
using System.ComponentModel.DataAnnotations;

namespace CorporateAssetRequestAPI.DTOs;

public class OneAssetOnlyAttribute : ValidationAttribute
{
    protected override ValidationResult IsValid(object? value, ValidationContext validationContext)
    {
        if (value is int quantity && quantity != 1)
        {
            return new ValidationResult(ErrorMessage ?? "Only one asset can be requested per submission. Please create separate requests for multiple assets.");
        }
        return ValidationResult.Success!;
    }
}

public class CreateAssetRequestDto
{
    [Required]
    public string AssetType { get; set; } = string.Empty;
    
   
    [Required]
    [OneAssetOnly(ErrorMessage = "You can only request one asset at a time. Create separate requests for additional assets.")]
    public int Quantity { get; set; } = 1;
    
    [Required]
    [MinLength(10)]
    [MaxLength(500)]
    public string Justification { get; set; } = string.Empty;
    
    [Required]
    public UrgencyLevel Urgency { get; set; }
    
    [Required]
    public DateTime PreferredDeliveryDate { get; set; }
}

public class ApproveRejectRequestDto
{
    [Required]
    public bool IsApproved { get; set; }
    
    [MaxLength(500)]
    public string? Comments { get; set; }
}

public class AllocateAssetDto
{
    [Required]
    public string AssetId { get; set; } = string.Empty;
    
    [Required]
    public DateTime DeliveryDate { get; set; }
}

public class AssetRequestDto
{
    public int Id { get; set; }
    public string EmployeeId { get; set; } = string.Empty;
    public string EmployeeName { get; set; } = string.Empty;
    public string AssetType { get; set; } = string.Empty;
    
   
    public int Quantity { get; set; } = 1;
    
    public string Justification { get; set; } = string.Empty;
    public UrgencyLevel Urgency { get; set; }
    public RequestStatus Status { get; set; }
    public DateTime PreferredDeliveryDate { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public string? Comments { get; set; }
    public string? ApprovedBy { get; set; }
    public DateTime? ApprovedAt { get; set; }
    public string? AllocatedAssetId { get; set; }
    public DateTime? DeliveredAt { get; set; }
    public string Department { get; set; } = string.Empty;
    
   
    public string? DepartmentHeadComments { get; set; }
    public string? DepartmentHeadApprovedBy { get; set; }
    public DateTime? DepartmentHeadApprovedAt { get; set; }
    

    public string StatusText => GetStatusText(Status);
    public string WorkflowStage => GetWorkflowStage(Status, Urgency);
    public string RequestSummary => $"1x {AssetType}"; // Always shows "1x Asset"
    
    private static string GetStatusText(RequestStatus status)
    {
        return status switch
        {
            RequestStatus.Pending => "Pending Review",
            RequestStatus.DepartmentHeadApproved => "Approved by Department Head",
            RequestStatus.AssetManagerApproved => "Approved for Allocation",
            RequestStatus.Rejected => "Rejected",
            RequestStatus.Allocated => "Asset Allocated",
            RequestStatus.Delivered => "Delivered",
            _ => "Unknown"
        };
    }
    
    private static string GetWorkflowStage(RequestStatus status, UrgencyLevel urgency)
    {
        return status switch
        {
            RequestStatus.Pending when urgency == UrgencyLevel.High => "Awaiting Department Head Approval",
            RequestStatus.Pending => "Awaiting Asset Manager Review",
            RequestStatus.DepartmentHeadApproved => "Awaiting Asset Manager Decision",
            RequestStatus.AssetManagerApproved => "Ready for Asset Allocation",
            RequestStatus.Rejected => "Request Denied",
            RequestStatus.Allocated => "Asset Allocated - Awaiting Delivery",
            RequestStatus.Delivered => "Request Complete",
            _ => "Unknown Stage"
        };
    }
}
