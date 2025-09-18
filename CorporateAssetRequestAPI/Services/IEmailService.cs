namespace CorporateAssetRequestAPI.Services;

public interface IEmailService
{
    Task SendEmailAsync(string to, string subject, string body);
    Task SendPasswordResetEmailAsync(string email, string name, string resetLink);
    Task SendRequestStatusNotificationAsync(string email, string requestId, string status, string? comments = null);
}
