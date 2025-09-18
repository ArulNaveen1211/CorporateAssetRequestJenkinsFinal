// Controllers/AssetRequestControllerTests.cs
using NUnit.Framework;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Extensions.Logging;
using CorporateAssetRequestAPI.Controllers;
using CorporateAssetRequestAPI.DTOs;
using CorporateAssetRequestAPI.Services;
using CorporateAssetRequestAPI.Models;
using CorporateAssetRequestAPI.Tests.Helpers;
using Moq;
using FluentAssertions;

namespace CorporateAssetRequestAPI.Tests.Controllers
{
    [TestFixture]
    public class AssetRequestControllerTests
    {
        private Mock<IAssetRequestService> _assetRequestServiceMock;
        private Mock<IAuthorizationService> _authorizationServiceMock;
        private Mock<ILogger<AssetRequestController>> _loggerMock;
        private AssetRequestController _controller;

        [SetUp]
        public void Setup()
        {
            _assetRequestServiceMock = new Mock<IAssetRequestService>();
            _authorizationServiceMock = new Mock<IAuthorizationService>();
            _loggerMock = new Mock<ILogger<AssetRequestController>>();

            _controller = new AssetRequestController(
                _assetRequestServiceMock.Object,
                _authorizationServiceMock.Object,
                _loggerMock.Object
            );

            TestHelper.SetupControllerContext(_controller, TestHelper.CreateTestUser("employee1", "Employee", "IT"));
        }

        [Test]
        public async Task CreateRequest_WithValidData_ShouldReturnCreatedResult()
        {
            // Arrange
            var createDto = new CreateAssetRequestDto
            {
                AssetType = "Laptop",
                Quantity = 1,
                Justification = "Need for development work",
                Urgency = Models.UrgencyLevel.Medium,
                PreferredDeliveryDate = DateTime.Now.AddDays(7)
            };

            var createdRequest = new AssetRequestDto
            {
                Id = 1,
                AssetType = "Laptop",
                Status = Models.RequestStatus.Pending,
                EmployeeId = "employee1"
            };

            _assetRequestServiceMock.Setup(x => x.CreateRequestAsync("employee1", createDto))
                                  .ReturnsAsync(createdRequest);

            // Act
            var result = await _controller.CreateRequest(createDto);

            // Assert
            result.Result.Should().BeOfType<CreatedAtActionResult>();
            var createdResult = result.Result as CreatedAtActionResult;
            createdResult.Value.Should().Be(createdRequest);
        }

        [Test]
        public async Task CreateRequest_WithPastDate_ShouldReturnBadRequest()
        {
            // Arrange
            var createDto = new CreateAssetRequestDto
            {
                AssetType = "Laptop",
                Quantity = 1,
                Justification = "Need for development work",
                Urgency = Models.UrgencyLevel.Medium,
                PreferredDeliveryDate = DateTime.Now.AddDays(-1) // Past date
            };

            // Act
            var result = await _controller.CreateRequest(createDto);

            // Assert
            result.Result.Should().BeOfType<BadRequestObjectResult>();
        }

        [Test]
        public async Task GetMyRequests_ShouldReturnUserRequests()
        {
            // Arrange
            var userRequests = new List<AssetRequestDto>
            {
                new AssetRequestDto { Id = 1, AssetType = "Laptop", EmployeeId = "employee1" },
                new AssetRequestDto { Id = 2, AssetType = "Mouse", EmployeeId = "employee1" }
            };

            _assetRequestServiceMock.Setup(x => x.GetRequestsByEmployeeAsync("employee1"))
                                  .ReturnsAsync(userRequests);

            // Act
            var result = await _controller.GetMyRequests();

            // Assert
            result.Result.Should().BeOfType<OkObjectResult>();
            var okResult = result.Result as OkObjectResult;
            var requests = okResult.Value as IEnumerable<AssetRequestDto>;
            requests.Should().HaveCount(2);
        }

        [Test]
        public async Task DepartmentHeadApproveReject_WithValidRequest_ShouldApprove()
        {
            // Arrange
            TestHelper.SetupControllerContext(_controller, TestHelper.CreateTestUser("depthead1", "DepartmentHead", "IT"));
            
            var approveDto = new ApproveRejectRequestDto 
            { 
                IsApproved = true, 
                Comments = "Approved for department needs" 
            };
            var approvedRequest = new AssetRequestDto { Id = 1, Status = Models.RequestStatus.DepartmentHeadApproved };

            _assetRequestServiceMock.Setup(x => x.ValidateDepartmentAccessAsync(1, "IT", "DepartmentHead"))
                                  .ReturnsAsync(true);
            _assetRequestServiceMock.Setup(x => x.DepartmentHeadApproveRejectAsync(1, "depthead1", approveDto))
                                  .ReturnsAsync(approvedRequest);

            // Act
            var result = await _controller.DepartmentHeadApproveReject(1, approveDto);

            // Assert
            result.Result.Should().BeOfType<OkObjectResult>();
        }

        [Test]
        public async Task GetRequest_AsOwner_ShouldReturnRequest()
        {
            // Arrange
            var request = new AssetRequestDto { Id = 1, EmployeeId = "employee1", AssetType = "Laptop" };
            _assetRequestServiceMock.Setup(x => x.GetRequestByIdAsync(1)).ReturnsAsync(request);

            // Act
            var result = await _controller.GetRequest(1);

            // Assert
            result.Result.Should().BeOfType<OkObjectResult>();
        }
    }
}
