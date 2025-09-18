using System.ComponentModel.DataAnnotations;

namespace CorporateAssetRequestAPI.Models;

public class Notification
{
    public int Id { get; set; }

    [Required]
    public string UserId { get; set; } = string.Empty;

    [Required]
    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [Required]
    [MaxLength(1000)]
    public string Message { get; set; } = string.Empty;

    public NotificationType Type { get; set; }

    public bool IsRead { get; set; } = false;

    public DateTime CreatedAt { get; set; } = DateTime.Now;

    public string? RelatedEntityType { get; set; }

    public string? RelatedEntityId { get; set; }
}

public enum NotificationType
{
    Info = 1,
    Warning = 2,
    Success = 3,
    Error = 4
}
