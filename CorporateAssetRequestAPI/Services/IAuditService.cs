using CorporateAssetRequestAPI.Models;

namespace CorporateAssetRequestAPI.Services;

public interface IAuditService
{
    Task LogActionAsync(string userId, string action, string? entityName = null, string? entityId = null, object? oldValues = null, object? newValues = null);
    Task<IEnumerable<AuditLog>> GetAuditLogsAsync(DateTime? fromDate = null, DateTime? toDate = null, string? userId = null);
}
