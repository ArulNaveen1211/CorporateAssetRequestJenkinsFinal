using Microsoft.Extensions.Options;
using System.Net;
using System.Net.Mail;

namespace CorporateAssetRequestAPI.Services;

public class EmailService : IEmailService
{
    private readonly EmailSettings _emailSettings;
    private readonly ILogger<EmailService> _logger;

    public EmailService(IConfiguration configuration, ILogger<EmailService> logger)
    {
        _emailSettings = configuration.GetSection("EmailSettings").Get<EmailSettings>() ?? new EmailSettings();
        _logger = logger;
    }

    public async Task SendEmailAsync(string to, string subject, string body)
    {
        try
        {
            using var client = new SmtpClient(_emailSettings.Host, _emailSettings.Port)
            {
                Credentials = new NetworkCredential(_emailSettings.Username, _emailSettings.Password),
                EnableSsl = _emailSettings.EnableSSL
            };

            var mailMessage = new MailMessage
            {
                From = new MailAddress(_emailSettings.FromEmail, _emailSettings.FromName),
                Subject = subject,
                Body = body,
                IsBodyHtml = true
            };

            mailMessage.To.Add(to);
            await client.SendMailAsync(mailMessage);

            _logger.LogInformation("Email sent successfully to {Email}", to);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send email to {Email}", to);
           
        }
    }

    public async Task SendPasswordResetEmailAsync(string email, string name, string resetLink)
    {
        var subject = "Password Reset Request";
        var body = $@"
            <html>
            <body>
                <h2>Password Reset Request</h2>
                <p>Dear {name},</p>
                <p>You have requested to reset your password. Click the link below to reset your password:</p>
                <p><a href='{resetLink}' style='background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;'>Reset Password</a></p>
                <p>If you did not request this password reset, please ignore this email.</p>
                <p>This link will expire in 24 hours.</p>
                <br>
                <p>Best regards,<br>Corporate Asset Request System</p>
            </body>
            </html>";

        await SendEmailAsync(email, subject, body);
    }

    public async Task SendRequestStatusNotificationAsync(string email, string requestId, string status, string? comments = null)
    {
        var subject = $"Asset Request #{requestId} - Status Update";
        var statusColor = status.ToLower() switch
        {
            "approved" => "#28a745",
            "rejected" => "#dc3545",
            "delivered" => "#17a2b8",
            _ => "#6c757d"
        };

        var body = $@"
            <html>
            <body>
                <h2>Asset Request Status Update</h2>
                <p>Your asset request #{requestId} has been <span style='color: {statusColor}; font-weight: bold;'>{status.ToUpper()}</span>.</p>
                {(string.IsNullOrEmpty(comments) ? "" : $"<p><strong>Comments:</strong> {comments}</p>")}
                <p>You can view the details of your request by logging into the Corporate Asset Request System.</p>
                <br>
                <p>Best regards,<br>Corporate Asset Request System</p>
            </body>
            </html>";

        await SendEmailAsync(email, subject, body);
    }
}

public class EmailSettings
{
    public string Host { get; set; } = string.Empty;
    public int Port { get; set; }
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string FromEmail { get; set; } = string.Empty;
    public string FromName { get; set; } = string.Empty;
    public bool EnableSSL { get; set; }
}
