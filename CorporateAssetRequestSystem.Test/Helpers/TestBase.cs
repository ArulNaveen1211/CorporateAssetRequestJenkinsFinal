// Helpers/TestHelper.cs
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using CorporateAssetRequestAPI.Data;
using CorporateAssetRequestAPI.Models;
using Moq;
using System.Security.Claims;

namespace CorporateAssetRequestAPI.Tests.Helpers
{
    public static class TestHelper
    {
        public static ApplicationDbContext CreateInMemoryContext()
        {
            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .Options;
            return new ApplicationDbContext(options);
        }

        public static Mock<UserManager<ApplicationUser>> CreateMockUserManager()
        {
            var store = new Mock<IUserStore<ApplicationUser>>();
            var mgr = new Mock<UserManager<ApplicationUser>>(
                store.Object, null, null, null, null, null, null, null, null);
            mgr.Object.UserValidators.Add(new UserValidator<ApplicationUser>());
            mgr.Object.PasswordValidators.Add(new PasswordValidator<ApplicationUser>());
            return mgr;
        }

        public static Mock<RoleManager<IdentityRole>> CreateMockRoleManager()
        {
            var store = new Mock<IRoleStore<IdentityRole>>();
            return new Mock<RoleManager<IdentityRole>>(
                store.Object, null, null, null, null);
        }

        public static Mock<SignInManager<ApplicationUser>> CreateMockSignInManager(
            Mock<UserManager<ApplicationUser>> userManager)
        {
            var contextAccessor = new Mock<IHttpContextAccessor>();
            var userPrincipalFactory = new Mock<IUserClaimsPrincipalFactory<ApplicationUser>>();
            return new Mock<SignInManager<ApplicationUser>>(
                userManager.Object, 
                contextAccessor.Object, 
                userPrincipalFactory.Object, 
                null, null, null, null);
        }

        public static ClaimsPrincipal CreateTestUser(string userId, string role, string department = "IT")
        {
            return new ClaimsPrincipal(new ClaimsIdentity(new[]
            {
                new Claim(ClaimTypes.NameIdentifier, userId),
                new Claim(ClaimTypes.Email, $"{userId}@company.com"),
                new Claim(ClaimTypes.Role, role),
                new Claim("department", department)
            }));
        }

        public static void SetupControllerContext(ControllerBase controller, ClaimsPrincipal user)
        {
            controller.ControllerContext = new ControllerContext()
            {
                HttpContext = new DefaultHttpContext() { User = user }
            };
        }

        public static Mock<IConfiguration> CreateMockConfiguration()
        {
            var config = new Mock<IConfiguration>();
            
            var jwtSection = new Mock<IConfigurationSection>();
            jwtSection.Setup(x => x["Secret"]).Returns("super-secret-key-that-is-at-least-256-bits-long-for-testing");
            jwtSection.Setup(x => x["ExpiryMinutes"]).Returns("60");
            jwtSection.Setup(x => x["Issuer"]).Returns("TestIssuer");
            jwtSection.Setup(x => x["Audience"]).Returns("TestAudience");

            var appSection = new Mock<IConfigurationSection>();
            appSection.Setup(x => x["BaseUrl"]).Returns("http://localhost:3000");

            config.Setup(x => x.GetSection("JwtSettings")).Returns(jwtSection.Object);
            config.Setup(x => x.GetSection("AppSettings")).Returns(appSection.Object);
            
            return config;
        }
    }
}
