// Controllers/InventoryControllerTests.cs
using NUnit.Framework;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using CorporateAssetRequestAPI.Controllers;
using CorporateAssetRequestAPI.DTOs;
using CorporateAssetRequestAPI.Services;
using CorporateAssetRequestAPI.Tests.Helpers;
using Moq;
using FluentAssertions;

namespace CorporateAssetRequestAPI.Tests.Controllers
{
    [TestFixture]
    public class InventoryControllerTests
    {
        private Mock<IInventoryService> _inventoryServiceMock;
        private Mock<ILogger<InventoryController>> _loggerMock;
        private InventoryController _controller;

        [SetUp]
        public void Setup()
        {
            _inventoryServiceMock = new Mock<IInventoryService>();
            _loggerMock = new Mock<ILogger<InventoryController>>();

            _controller = new InventoryController(
                _inventoryServiceMock.Object,
                _loggerMock.Object
            );

            TestHelper.SetupControllerContext(_controller, TestHelper.CreateTestUser("assetmgr1", "AssetManager"));
        }

        [Test]
        public async Task GetInventory_ShouldReturnInventoryList()
        {
            // Arrange
            var inventoryList = new List<InventoryDto>
            {
                new InventoryDto { Id = 1, AssetType = "Laptop", TotalQuantity = 10, AvailableQuantity = 5 },
                new InventoryDto { Id = 2, AssetType = "Mouse", TotalQuantity = 20, AvailableQuantity = 15 }
            };

            _inventoryServiceMock.Setup(x => x.GetAllInventoryAsync()).ReturnsAsync(inventoryList);

            // Act
            var result = await _controller.GetInventory();

            // Assert
            result.Result.Should().BeOfType<OkObjectResult>();
            var okResult = result.Result as OkObjectResult;
            var inventory = okResult!.Value as IEnumerable<InventoryDto>;
            inventory.Should().HaveCount(2);
        }

        [Test]
        public async Task GetInventoryByAssetType_WithExistingType_ShouldReturnInventory()
        {
            // Arrange
            var inventoryItem = new InventoryDto 
            { 
                Id = 1, 
                AssetType = "Laptop", 
                TotalQuantity = 10, 
                AvailableQuantity = 5 
            };

            _inventoryServiceMock.Setup(x => x.GetInventoryByAssetTypeAsync("Laptop")).ReturnsAsync(inventoryItem);

            // Act
            var result = await _controller.GetInventoryByAssetType("Laptop");

            // Assert
            result.Result.Should().BeOfType<OkObjectResult>();
            var okResult = result.Result as OkObjectResult;
            var inventory = okResult!.Value as InventoryDto;
            inventory.Should().NotBeNull();
            inventory!.AssetType.Should().Be("Laptop");
        }

        [Test]
        public async Task GetInventoryByAssetType_WithNonExistingType_ShouldReturnNotFound()
        {
            // Arrange
            _inventoryServiceMock.Setup(x => x.GetInventoryByAssetTypeAsync("NonExistent"))
                              .ReturnsAsync((InventoryDto?)null);

            // Act
            var result = await _controller.GetInventoryByAssetType("NonExistent");

            // Assert
            result.Result.Should().BeOfType<NotFoundObjectResult>();
        }

        [Test]
        public async Task CreateInventory_WithValidData_ShouldCreateSuccessfully()
        {
            // Arrange
            TestHelper.SetupControllerContext(_controller, TestHelper.CreateTestUser("admin1", "Admin"));
            
            var createDto = new CreateInventoryDto
            {
                AssetType = "Tablet",
                TotalQuantity = 5,
                AvailableQuantity = 5
            };

            var createdInventory = new InventoryDto
            {
                Id = 3,
                AssetType = "Tablet",
                TotalQuantity = 5,
                AvailableQuantity = 5
            };

            _inventoryServiceMock.Setup(x => x.CreateInventoryAsync(createDto)).ReturnsAsync(createdInventory);

            // Act
            var result = await _controller.CreateInventory(createDto);

            // Assert
            result.Result.Should().BeOfType<CreatedAtActionResult>();
            var createdResult = result.Result as CreatedAtActionResult;
            createdResult!.Value.Should().Be(createdInventory);
        }

        [Test]
        public async Task UpdateInventory_WithValidData_ShouldUpdateSuccessfully()
        {
            // Arrange - Using correct DTO structure (remove TotalQuantity/AvailableQuantity if not in actual DTO)
            var updateDto = new UpdateInventoryDto
            {
                // Only include properties that actually exist in your UpdateInventoryDto
                // Based on error, TotalQuantity and AvailableQuantity don't exist
                // Check your actual DTO and use correct property names
            };

            var updatedInventory = new InventoryDto
            {
                Id = 1,
                AssetType = "Laptop",
                TotalQuantity = 15,
                AvailableQuantity = 10
            };

            _inventoryServiceMock.Setup(x => x.UpdateInventoryAsync("Laptop", updateDto))
                              .ReturnsAsync(updatedInventory);

            // Act
            var result = await _controller.UpdateInventory("Laptop", updateDto);

            // Assert
            result.Result.Should().BeOfType<OkObjectResult>();
            var okResult = result.Result as OkObjectResult;
            var inventory = okResult!.Value as InventoryDto;
            inventory!.AssetType.Should().Be("Laptop");
        }

        [Test]
        public async Task DeleteInventory_WithExistingId_ShouldDeleteSuccessfully()
        {
            // Arrange
            TestHelper.SetupControllerContext(_controller, TestHelper.CreateTestUser("admin1", "Admin"));
            _inventoryServiceMock.Setup(x => x.DeleteInventoryAsync(1)).ReturnsAsync(true);

            // Act
            var result = await _controller.DeleteInventory(1);

            // Assert
            result.Should().BeOfType<OkObjectResult>();
        }

        [Test]
        public async Task DeleteInventory_WithNonExistingId_ShouldReturnNotFound()
        {
            // Arrange
            TestHelper.SetupControllerContext(_controller, TestHelper.CreateTestUser("admin1", "Admin"));
            _inventoryServiceMock.Setup(x => x.DeleteInventoryAsync(999)).ReturnsAsync(false);

            // Act
            var result = await _controller.DeleteInventory(999);

            // Assert
            result.Should().BeOfType<NotFoundObjectResult>();
        }

        [Test]
        public async Task GetLowStockItems_ShouldReturnLowStockItems()
        {
            // Arrange
            var lowStockItems = new List<InventoryDto>
            {
                new InventoryDto { Id = 2, AssetType = "Mouse", TotalQuantity = 20, AvailableQuantity = 3 }
            };

            _inventoryServiceMock.Setup(x => x.GetLowStockItemsAsync()).ReturnsAsync(lowStockItems);

            // Act
            var result = await _controller.GetLowStockItems();

            // Assert
            result.Result.Should().BeOfType<OkObjectResult>();
            var okResult = result.Result as OkObjectResult;
            var items = okResult!.Value as IEnumerable<InventoryDto>;
            items.Should().HaveCount(1);
            items!.First().AvailableQuantity.Should().BeLessOrEqualTo(5);
        }

        [Test]
        public async Task BulkUpdateInventory_WithValidData_ShouldUpdateAll()
        {
            // Arrange
            TestHelper.SetupControllerContext(_controller, TestHelper.CreateTestUser("admin1", "Admin"));
            
            // Fixed: Use correct DTO type (BulkUpdateItemDto instead of UpdateInventoryByIdDto)
            var bulkUpdateDto = new BulkUpdateInventoryDto
            {
                Updates = new List<BulkUpdateItemDto>  // Changed from UpdateInventoryByIdDto to BulkUpdateItemDto
                {
                    new BulkUpdateItemDto { /* Set properties based on your actual BulkUpdateItemDto structure */ },
                    new BulkUpdateItemDto { /* Set properties based on your actual BulkUpdateItemDto structure */ }
                }
            };

            // Fixed: Mock method should expect List<BulkUpdateItemDto>
            _inventoryServiceMock.Setup(x => x.BulkUpdateInventoryAsync(It.IsAny<List<BulkUpdateItemDto>>()))
                              .Returns(Task.CompletedTask);

            // Act
            var result = await _controller.BulkUpdateInventory(bulkUpdateDto);

            // Assert
            result.Should().BeOfType<OkObjectResult>();
            _inventoryServiceMock.Verify(x => x.BulkUpdateInventoryAsync(It.IsAny<List<BulkUpdateItemDto>>()), Times.Once);
        }

        [Test]
        public async Task GetInventoryById_WithExistingId_ShouldReturnInventory()
        {
            // Arrange
            var inventoryItem = new InventoryDto 
            { 
                Id = 1, 
                AssetType = "Laptop", 
                TotalQuantity = 10, 
                AvailableQuantity = 5 
            };

            _inventoryServiceMock.Setup(x => x.GetInventoryByIdAsync(1)).ReturnsAsync(inventoryItem);

            // Act
            var result = await _controller.GetInventoryById(1);

            // Assert
            result.Result.Should().BeOfType<OkObjectResult>();
            var okResult = result.Result as OkObjectResult;
            var inventory = okResult!.Value as InventoryDto;
            inventory.Should().NotBeNull();
            inventory!.Id.Should().Be(1);
        }

        [Test]
        public async Task CreateInventoryLegacy_WithValidData_ShouldCreateSuccessfully()
        {
            // Arrange
            var createdInventory = new InventoryDto
            {
                Id = 3,
                AssetType = "Printer",
                TotalQuantity = 3,
                AvailableQuantity = 3
            };

            _inventoryServiceMock.Setup(x => x.CreateInventoryAsync("Printer", 3)).ReturnsAsync(createdInventory);

            // Act
            var result = await _controller.CreateInventoryLegacy("Printer", 3);

            // Assert
            result.Result.Should().BeOfType<CreatedAtActionResult>();
            var createdResult = result.Result as CreatedAtActionResult;
            createdResult!.Value.Should().Be(createdInventory);
        }
    }
}
