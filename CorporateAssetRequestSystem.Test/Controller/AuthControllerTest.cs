// Controllers/AuthControllerTests.cs
using NUnit.Framework;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using CorporateAssetRequestAPI.Controllers;
using CorporateAssetRequestAPI.Models;
using CorporateAssetRequestAPI.DTOs;
using CorporateAssetRequestAPI.Services;
using CorporateAssetRequestAPI.Tests.Helpers;
using Moq;
using FluentAssertions;

namespace CorporateAssetRequestAPI.Tests.Controllers
{
    [TestFixture]
    public class AuthControllerTests
    {
        private Mock<UserManager<ApplicationUser>> _userManagerMock;
        private Mock<SignInManager<ApplicationUser>> _signInManagerMock;
        private Mock<RoleManager<IdentityRole>> _roleManagerMock;
        private Mock<IConfiguration> _configurationMock;
        private Mock<IEmailService> _emailServiceMock;
        private Mock<IAuditService> _auditServiceMock;
        private AuthController _controller;

        [SetUp]
        public void Setup()
        {
            _userManagerMock = TestHelper.CreateMockUserManager();
            _signInManagerMock = TestHelper.CreateMockSignInManager(_userManagerMock);
            _roleManagerMock = TestHelper.CreateMockRoleManager();
            _configurationMock = TestHelper.CreateMockConfiguration();
            _emailServiceMock = new Mock<IEmailService>();
            _auditServiceMock = new Mock<IAuditService>();

            _controller = new AuthController(
                _userManagerMock.Object,
                _signInManagerMock.Object,
                _roleManagerMock.Object,
                _configurationMock.Object,
                _emailServiceMock.Object,
                _auditServiceMock.Object
            );
        }

        [Test]
        public async Task Login_WithValidCredentials_ShouldReturnToken()
        {
            // Arrange
            var loginDto = new LoginDto { Email = "john@company.com", Password = "Password@123" };
            var user = new ApplicationUser 
            { 
                Id = "user1", 
                Email = "john@company.com", 
                FirstName = "John", 
                LastName = "Doe",
                Department = "IT",
                IsActive = true,
                CreatedAt = DateTime.Now.AddDays(-30)
            };

            _userManagerMock.Setup(x => x.FindByEmailAsync(loginDto.Email)).ReturnsAsync(user);
            _signInManagerMock.Setup(x => x.CheckPasswordSignInAsync(user, loginDto.Password, false))
                           .ReturnsAsync(Microsoft.AspNetCore.Identity.SignInResult.Success);
            _userManagerMock.Setup(x => x.GetRolesAsync(user)).ReturnsAsync(new List<string> { "Employee" });

            // Act
            var result = await _controller.Login(loginDto);

            // Assert
            result.Result.Should().BeOfType<OkObjectResult>();
            var okResult = result.Result as OkObjectResult;
            var response = okResult.Value as LoginResponseDto;
            response.Should().NotBeNull();
            response.Token.Should().NotBeNullOrEmpty();
            response.User.Email.Should().Be("john@company.com");
        }

        [Test]
        public async Task Login_WithInvalidCredentials_ShouldReturnBadRequest()
        {
            // Arrange
            var loginDto = new LoginDto { Email = "john@company.com", Password = "WrongPassword" };
            var user = new ApplicationUser { Id = "user1", Email = "john@company.com", IsActive = true };

            _userManagerMock.Setup(x => x.FindByEmailAsync(loginDto.Email)).ReturnsAsync(user);
            _signInManagerMock.Setup(x => x.CheckPasswordSignInAsync(user, loginDto.Password, false))
                           .ReturnsAsync(Microsoft.AspNetCore.Identity.SignInResult.Failed);

            // Act
            var result = await _controller.Login(loginDto);

            // Assert
            result.Result.Should().BeOfType<BadRequestObjectResult>();
        }

        [Test]
        public async Task Register_WithValidData_ShouldCreateUser()
        {
            // Arrange
            TestHelper.SetupControllerContext(_controller, TestHelper.CreateTestUser("admin1", "Admin"));
            
            var registerDto = new RegisterDto
            {
                Email = "newuser@company.com",
                FirstName = "New",
                LastName = "User",
                Department = "IT",
                Role = "Employee",
                Password = "Password@123"
            };

            _userManagerMock.Setup(x => x.FindByEmailAsync(registerDto.Email))
                          .ReturnsAsync((ApplicationUser)null);
            _userManagerMock.Setup(x => x.CreateAsync(It.IsAny<ApplicationUser>(), registerDto.Password))
                          .ReturnsAsync(IdentityResult.Success);
            _roleManagerMock.Setup(x => x.RoleExistsAsync(registerDto.Role)).ReturnsAsync(true);
            _userManagerMock.Setup(x => x.GeneratePasswordResetTokenAsync(It.IsAny<ApplicationUser>()))
                          .ReturnsAsync("reset-token");

            // Act
            var result = await _controller.Register(registerDto);

            // Assert
            result.Result.Should().BeOfType<OkObjectResult>();
            var okResult = result.Result as OkObjectResult;
            var userDto = okResult.Value as UserDto;
            userDto.Should().NotBeNull();
            userDto.Email.Should().Be(registerDto.Email);
        }

        [Test]
        public async Task GetCurrentUser_WithValidUser_ShouldReturnUserInfo()
        {
            // Arrange
            var user = new ApplicationUser 
            { 
                Id = "user1", 
                Email = "john@company.com", 
                FirstName = "John", 
                LastName = "Doe",
                Department = "IT",
                IsActive = true,
                CreatedAt = DateTime.Now.AddDays(-30)
            };

            TestHelper.SetupControllerContext(_controller, TestHelper.CreateTestUser("user1", "Employee"));
            _userManagerMock.Setup(x => x.FindByIdAsync("user1")).ReturnsAsync(user);
            _userManagerMock.Setup(x => x.GetRolesAsync(user)).ReturnsAsync(new List<string> { "Employee" });

            // Act
            var result = await _controller.GetCurrentUser();

            // Assert
            result.Result.Should().BeOfType<OkObjectResult>();
            var okResult = result.Result as OkObjectResult;
            var userDto = okResult.Value as UserDto;
            userDto.Should().NotBeNull();
            userDto.Email.Should().Be("john@company.com");
        }
    }
}
