// Controllers/AdminControllerTests.cs
using NUnit.Framework;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Identity;
using CorporateAssetRequestAPI.Controllers;
using CorporateAssetRequestAPI.Data;
using CorporateAssetRequestAPI.Models;
using CorporateAssetRequestAPI.DTOs;
using CorporateAssetRequestAPI.Services;
using CorporateAssetRequestAPI.Tests.Helpers;
using Moq;
using FluentAssertions;

namespace CorporateAssetRequestAPI.Tests.Controllers
{
    [TestFixture]
    public class AdminControllerTests
    {
        private ApplicationDbContext _context;
        private Mock<UserManager<ApplicationUser>> _userManagerMock;
        private Mock<RoleManager<IdentityRole>> _roleManagerMock;
        private Mock<IAuditService> _auditServiceMock;
        private Mock<IReportService> _reportServiceMock;
        private AdminController _controller;

        [SetUp]
        public void Setup()
        {
            _context = TestHelper.CreateInMemoryContext();
            _userManagerMock = TestHelper.CreateMockUserManager();
            _roleManagerMock = TestHelper.CreateMockRoleManager();
            _auditServiceMock = new Mock<IAuditService>();
            _reportServiceMock = new Mock<IReportService>();

            _controller = new AdminController(
                _userManagerMock.Object,
                _roleManagerMock.Object,
                _auditServiceMock.Object,
                _reportServiceMock.Object,
                _context
            );

            TestHelper.SetupControllerContext(_controller, TestHelper.CreateTestUser("admin1", "Admin"));
        }

        [Test]
        public async Task GetUsers_ShouldReturnUserList()
        {
            // Arrange
            var users = new List<ApplicationUser>
            {
                new ApplicationUser { Id = "1", Email = "john@company.com", FirstName = "John", LastName = "Doe", Department = "IT", IsActive = true },
                new ApplicationUser { Id = "2", Email = "jane@company.com", FirstName = "Jane", LastName = "Smith", Department = "HR", IsActive = true }
            }.AsQueryable();

            _userManagerMock.Setup(x => x.Users).Returns(users);
            _userManagerMock.Setup(x => x.GetRolesAsync(It.IsAny<ApplicationUser>()))
                          .ReturnsAsync(new List<string> { "Employee" });

            // Act
            var result = await _controller.GetUsers();

            // Assert
            var okResult = result.Result as OkObjectResult;
            okResult.Should().NotBeNull();
            var userDtos = okResult!.Value as List<UserDto>;
            userDtos.Should().HaveCount(2);
            userDtos![0].Email.Should().Be("john@company.com");
            userDtos[1].Email.Should().Be("jane@company.com");
        }

        [Test]
        public async Task GetRequestsByStatus_ShouldReturnStatusCounts()
        {
            // Arrange - Create test data with proper RequestStatus enum values
            _context.AssetRequests.AddRange(new List<AssetRequest>
            {
                new AssetRequest 
                { 
                    Id = 1, 
                    Status = RequestStatus.Pending, 
                    EmployeeId = "1", 
                    AssetType = "Laptop", 
                    Quantity = 1, 
                    Justification = "Work need", 
                    Urgency = UrgencyLevel.Medium, 
                    PreferredDeliveryDate = DateTime.Now.AddDays(7),
                    CreatedAt = DateTime.Now,
                    UpdatedAt = DateTime.Now
                },
                new AssetRequest 
                { 
                    Id = 2, 
                    Status = RequestStatus.AssetManagerApproved, 
                    EmployeeId = "2", 
                    AssetType = "Mouse", 
                    Quantity = 1, 
                    Justification = "Work need", 
                    Urgency = UrgencyLevel.Low, 
                    PreferredDeliveryDate = DateTime.Now.AddDays(5),
                    CreatedAt = DateTime.Now,
                    UpdatedAt = DateTime.Now
                },
                new AssetRequest 
                { 
                    Id = 3, 
                    Status = RequestStatus.Rejected, 
                    EmployeeId = "1", 
                    AssetType = "Keyboard", 
                    Quantity = 1, 
                    Justification = "Work need", 
                    Urgency = UrgencyLevel.High, 
                    PreferredDeliveryDate = DateTime.Now.AddDays(3),
                    CreatedAt = DateTime.Now,
                    UpdatedAt = DateTime.Now
                }
            });
            await _context.SaveChangesAsync();

            // Act
            var result = await _controller.GetRequestsByStatus();

            // Assert
            var okResult = result.Result as OkObjectResult;
            okResult.Should().NotBeNull();
            
            // Use proper casting instead of dynamic to avoid runtime binding issues
            var data = okResult!.Value;
            data.Should().NotBeNull();
            
            // Use reflection to get property values safely
            var dataType = data!.GetType();
            var pendingProperty = dataType.GetProperty("pending");
            var approvedProperty = dataType.GetProperty("approved");
            var rejectedProperty = dataType.GetProperty("rejected");
            
            pendingProperty.Should().NotBeNull();
            approvedProperty.Should().NotBeNull();
            rejectedProperty.Should().NotBeNull();
            
            var pendingValue = (int)pendingProperty!.GetValue(data)!;
            var approvedValue = (int)approvedProperty!.GetValue(data)!;
            var rejectedValue = (int)rejectedProperty!.GetValue(data)!;
            
            pendingValue.Should().Be(1);
            approvedValue.Should().Be(1);
            rejectedValue.Should().Be(1);
        }

        [Test]
        public async Task UpdateUserRole_WithValidData_ShouldUpdateRole()
        {
            // Arrange
            var user = new ApplicationUser { Id = "user1", FirstName = "John" };
            _userManagerMock.Setup(x => x.FindByIdAsync("user1")).ReturnsAsync(user);
            _userManagerMock.Setup(x => x.GetRolesAsync(user)).ReturnsAsync(new List<string> { "Employee" });
            _roleManagerMock.Setup(x => x.RoleExistsAsync("Admin")).ReturnsAsync(true);

            // Act
            var result = await _controller.UpdateUserRole("user1", "Admin");

            // Assert
            result.Should().BeOfType<OkResult>();
            _userManagerMock.Verify(x => x.RemoveFromRolesAsync(user, It.IsAny<IEnumerable<string>>()), Times.Once);
            _userManagerMock.Verify(x => x.AddToRoleAsync(user, "Admin"), Times.Once);
        }

        [Test]
        public async Task UpdateUserStatus_WithValidData_ShouldUpdateStatus()
        {
            // Arrange
            var user = new ApplicationUser { Id = "user1", IsActive = true };
            _userManagerMock.Setup(x => x.FindByIdAsync("user1")).ReturnsAsync(user);
            _userManagerMock.Setup(x => x.UpdateAsync(user)).ReturnsAsync(IdentityResult.Success);

            // Act
            var result = await _controller.UpdateUserStatus("user1", false);

            // Assert
            result.Should().BeOfType<OkResult>();
            user.IsActive.Should().BeFalse();
            _userManagerMock.Verify(x => x.UpdateAsync(user), Times.Once);
        }

        [Test]
        public async Task DeleteUser_WithValidId_ShouldDeleteUser()
        {
            // Arrange
            var user = new ApplicationUser { Id = "user1" };
            _userManagerMock.Setup(x => x.FindByIdAsync("user1")).ReturnsAsync(user);
            _userManagerMock.Setup(x => x.DeleteAsync(user)).ReturnsAsync(IdentityResult.Success);

            // Act
            var result = await _controller.DeleteUser("user1");

            // Assert
            result.Should().BeOfType<NoContentResult>();
            _userManagerMock.Verify(x => x.DeleteAsync(user), Times.Once);
        }

        [TearDown]
        public void TearDown()
        {
            _context.Dispose();
        }
    }
}
