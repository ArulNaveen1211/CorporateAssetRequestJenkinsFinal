using CorporateAssetRequestAPI.DTOs;
using CorporateAssetRequestAPI.Models;
using CorporateAssetRequestAPI.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CorporateAssetRequestAPI.Data;

namespace CorporateAssetRequestAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class AdminController : ControllerBase
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly RoleManager<IdentityRole> _roleManager;
    private readonly IAuditService _auditService;
    private readonly IReportService _reportService;
    private readonly ApplicationDbContext _context; 

    public AdminController(
        UserManager<ApplicationUser> userManager,
        RoleManager<IdentityRole> roleManager,
        IAuditService auditService,
        IReportService reportService,
        ApplicationDbContext context) 
    {
        _userManager = userManager;
        _roleManager = roleManager;
        _auditService = auditService;
        _reportService = reportService;
        _context = context; 
    }

    [HttpGet("users")]
    public async Task<ActionResult<IEnumerable<UserDto>>> GetUsers()
    {
        var users = _userManager.Users.ToList();
        var userDtos = new List<UserDto>();

        foreach (var user in users)
        {
            var roles = await _userManager.GetRolesAsync(user);
            userDtos.Add(new UserDto
            {
                Id = user.Id,
                Email = user.Email!,
                FirstName = user.FirstName,
                LastName = user.LastName,
                Department = user.Department,
                Role = roles.FirstOrDefault() ?? "Employee",
                IsActive = user.IsActive,
                CreatedAt = user.CreatedAt
            });
        }

        return Ok(userDtos);
    }

    [HttpPut("users/{id}/role")]
    public async Task<IActionResult> UpdateUserRole(string id, [FromBody] string role)
    {
        var user = await _userManager.FindByIdAsync(id);
        if (user == null)
            return NotFound();

        var currentRoles = await _userManager.GetRolesAsync(user);
        await _userManager.RemoveFromRolesAsync(user, currentRoles);

        if (!await _roleManager.RoleExistsAsync(role))
        {
            await _roleManager.CreateAsync(new IdentityRole(role));
        }

        await _userManager.AddToRoleAsync(user, role);

        return Ok();
    }

    [HttpPut("users/{id}/status")]
    public async Task<IActionResult> UpdateUserStatus(string id, [FromBody] bool isActive)
    {
        var user = await _userManager.FindByIdAsync(id);
        if (user == null)
            return NotFound();

        user.IsActive = isActive;
        await _userManager.UpdateAsync(user);

        return Ok();
    }

    [HttpDelete("users/{id}")]
    public async Task<IActionResult> DeleteUser(string id)
    {
        var user = await _userManager.FindByIdAsync(id);
        if (user == null)
            return NotFound();

        await _userManager.DeleteAsync(user);

        return NoContent();
    }

    [HttpGet("audit-logs")]
    public async Task<ActionResult<IEnumerable<AuditLog>>> GetAuditLogs(
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate,
        [FromQuery] string? userId)
    {
        var logs = await _auditService.GetAuditLogsAsync(fromDate, toDate, userId);
        return Ok(logs);
    }

    [HttpGet("analytics/requests-by-status")]
    public async Task<ActionResult<object>> GetRequestsByStatus()
    {
        try
        {
           
            var requests = await _context.AssetRequests.ToListAsync();

           
            var statusCounts = new
            {
                pending = requests.Count(r => r.Status == RequestStatus.Pending || 
                                            r.Status == RequestStatus.DepartmentHeadApproved),
                approved = requests.Count(r => r.Status == RequestStatus.AssetManagerApproved ||
                                             r.Status == RequestStatus.Allocated ||
                                             r.Status == RequestStatus.Delivered),
                rejected = requests.Count(r => r.Status == RequestStatus.Rejected),
                allocated = requests.Count(r => r.Status == RequestStatus.Allocated),
                delivered = requests.Count(r => r.Status == RequestStatus.Delivered)
            };

            return Ok(statusCounts);
        }
        catch (Exception ex)
        {
            return StatusCode(500, $"Error calculating status distribution: {ex.Message}");
        }
    }

    [HttpGet("analytics/requests-by-department")]
    public async Task<ActionResult<object>> GetRequestsByDepartment()
    {
        try
        {
            var departmentStats = await (from request in _context.AssetRequests
                                       join user in _context.Users on request.EmployeeId equals user.Id
                                       group request by user.Department into g
                                       select new
                                       {
                                           department = g.Key ?? "Unknown",
                                           count = g.Count()
                                       })
                                       .OrderByDescending(d => d.count)
                                       .ToListAsync();

            return Ok(departmentStats);
        }
        catch (Exception ex)
        {
            return StatusCode(500, $"Error calculating department statistics: {ex.Message}");
        }
    }

    [HttpGet("analytics/turnaround-time")]
    public async Task<ActionResult<object>> GetTurnaroundTime()
    {
        try
        {
            var completedRequests = await _context.AssetRequests
                .Where(r => r.Status == RequestStatus.AssetManagerApproved ||
                           r.Status == RequestStatus.Allocated ||
                           r.Status == RequestStatus.Delivered)
                .ToListAsync();

            if (!completedRequests.Any())
            {
                return Ok(new
                {
                    averageDays = 0.0,
                    breakdown = new[]
                    {
                        new { role = "AssetManager", avgDays = 0.0 },
                        new { role = "DepartmentHead", avgDays = 0.0 }
                    }
                });
            }

        
            double totalAssetManagerDays = 0;
            double totalDepartmentHeadDays = 0;
            int assetManagerCount = 0;
            int departmentHeadCount = 0;
            double totalProcessingDays = 0;

            foreach (var request in completedRequests)
            {
                var processingDays = (request.UpdatedAt - request.CreatedAt).TotalDays;
                if (processingDays <= 0) processingDays = 1; 

                totalProcessingDays += processingDays;

               
                if (request.Urgency == UrgencyLevel.High)
                {
                    departmentHeadCount++;
                    totalDepartmentHeadDays += processingDays * 0.65; 
                    
                    assetManagerCount++;
                    totalAssetManagerDays += processingDays * 0.35; 
                }
                else
                {
                    
                    assetManagerCount++;
                    totalAssetManagerDays += processingDays;
                }
            }

            var result = new
            {
                averageDays = Math.Round(totalProcessingDays / completedRequests.Count, 1),
                breakdown = new[]
                {
                    new 
                    { 
                        role = "AssetManager", 
                        avgDays = assetManagerCount > 0 ? Math.Round(totalAssetManagerDays / assetManagerCount, 1) : 0.0
                    },
                    new 
                    { 
                        role = "DepartmentHead", 
                        avgDays = departmentHeadCount > 0 ? Math.Round(totalDepartmentHeadDays / departmentHeadCount, 1) : 0.0
                    }
                }
            };

            return Ok(result);
        }
        catch (Exception ex)
        {
            return StatusCode(500, $"Error calculating turnaround time: {ex.Message}");
        }
    }

    
    [HttpGet("analytics/dashboard-stats")]
    public async Task<ActionResult<object>> GetDashboardStats()
    {
        try
        {
           
            var allRequests = await _context.AssetRequests.ToListAsync();

           
            var totalUsers = await _userManager.Users.CountAsync();

          
            var totalAssets = await _context.Inventories.CountAsync();
            var availableAssets = await _context.Inventories
    .Where(i => (int)i.Status == 1) 
    .CountAsync();
            var lowStockAssets = await _context.Inventories
                .Where(i => i.AvailableQuantity <= 5)
                .CountAsync();

           
            var statusDistribution = new
            {
                pending = allRequests.Count(r => r.Status == RequestStatus.Pending || 
                                               r.Status == RequestStatus.DepartmentHeadApproved),
                approved = allRequests.Count(r => r.Status == RequestStatus.AssetManagerApproved ||
                                                r.Status == RequestStatus.Allocated ||
                                                r.Status == RequestStatus.Delivered),
                rejected = allRequests.Count(r => r.Status == RequestStatus.Rejected)
            };

           
            var departmentStats = await (from request in _context.AssetRequests
                                       join user in _context.Users on request.EmployeeId equals user.Id
                                       group request by user.Department into g
                                       select new
                                       {
                                           department = g.Key ?? "Unknown",
                                           totalRequests = g.Count(),
                                           percentage = allRequests.Count > 0 ? 
                                               Math.Round((double)g.Count() / allRequests.Count * 100, 1).ToString() + "%" : "0%"
                                       })
                                       .OrderByDescending(d => d.totalRequests)
                                       .ToListAsync();

            var dashboardStats = new
            {
                systemStats = new
                {
                    totalUsers,
                    totalRequests = allRequests.Count,
                    totalAssets,
                    availableAssets,
                    lowStockAssets
                },
                statusDistribution,
                departmentData = departmentStats
            };

            return Ok(dashboardStats);
        }
        catch (Exception ex)
        {
            return StatusCode(500, $"Error loading dashboard statistics: {ex.Message}");
        }
    }

    [HttpPost("export-report")]
    public async Task<IActionResult> ExportReport([FromBody] ExportReportDto dto)
    {
        try
        {
            var reportData = await _reportService.GenerateReportDataAsync(dto.StartDate, dto.EndDate);
            
            byte[] fileBytes;
            string fileName;
            string contentType;

            if (dto.Format.ToUpper() == "PDF")
            {
                fileBytes = _reportService.GeneratePdfReport(reportData);
                fileName = $"AssetRequestReport_{dto.StartDate:yyyyMMdd}_{dto.EndDate:yyyyMMdd}.pdf";
                contentType = "application/pdf";
            }
            else if (dto.Format.ToUpper() == "EXCEL")
            {
                fileBytes = _reportService.GenerateExcelReport(reportData);
                fileName = $"AssetRequestReport_{dto.StartDate:yyyyMMdd}_{dto.EndDate:yyyyMMdd}.xlsx";
                contentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
            }
            else
            {
                return BadRequest("Invalid format. Use 'PDF' or 'Excel'.");
            }

            return File(fileBytes, contentType, fileName);
        }
        catch (Exception ex)
        {
            return BadRequest($"Failed to generate report: {ex.Message}");
        }
    }
}
