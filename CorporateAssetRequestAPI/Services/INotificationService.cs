using CorporateAssetRequestAPI.Models;

namespace CorporateAssetRequestAPI.Services;

public interface INotificationService
{
    Task CreateNotificationAsync(string userId, string title, string message, NotificationType type);
    Task<IEnumerable<Notification>> GetUserNotificationsAsync(string userId);
    Task MarkAsReadAsync(int notificationId);
}
