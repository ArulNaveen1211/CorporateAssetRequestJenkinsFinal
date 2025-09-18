using System.ComponentModel.DataAnnotations;

namespace CorporateAssetRequestAPI.Models;

public class AssetRequest
{
    public int Id { get; set; }
    
    [Required]
    public string EmployeeId { get; set; } = string.Empty;
    
    [Required]
    [MaxLength(100)]
    public string AssetType { get; set; } = string.Empty;
    
    [Required]
    [Range(1, int.MaxValue, ErrorMessage = "Quantity must be at least 1")]
    public int Quantity { get; set; } = 1;
    
    [Required]
    [MinLength(10)]
    [MaxLength(500)]
    public string Justification { get; set; } = string.Empty;
    
    [Required]
    public UrgencyLevel Urgency { get; set; }
    
    [Required]
    public RequestStatus Status { get; set; } = RequestStatus.Pending;
    
    [Required]
    public DateTime PreferredDeliveryDate { get; set; }
    
    public DateTime CreatedAt { get; set; } = DateTime.Now;
    public DateTime UpdatedAt { get; set; } = DateTime.Now;
    
    [MaxLength(500)]
    public string? Comments { get; set; }
    
    public string? ApprovedBy { get; set; }
    public DateTime? ApprovedAt { get; set; }
    
    // NEW: Department Head specific fields
    public string? DepartmentHeadApprovedBy { get; set; }
    public DateTime? DepartmentHeadApprovedAt { get; set; }
    public string? DepartmentHeadComments { get; set; }
    
    public string? AllocatedAssetId { get; set; }
    public DateTime? DeliveredAt { get; set; }
}

public enum UrgencyLevel
{
    Low = 1,
    Medium = 2,
    High = 3
}

public enum RequestStatus
{
    Pending = 1,                    
    DepartmentHeadApproved = 2,     
    AssetManagerApproved = 3,       
    Rejected = 4,                   
    Allocated = 5,                  
    Delivered = 6                   
}
