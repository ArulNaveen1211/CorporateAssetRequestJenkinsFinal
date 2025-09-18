using CorporateAssetRequestAPI.Models;
using Microsoft.AspNetCore.Identity;

namespace CorporateAssetRequestAPI.Data;

public static class SeedData
{
    public static async Task Initialize(
        ApplicationDbContext context,
        UserManager<ApplicationUser> userManager,
        RoleManager<IdentityRole> roleManager)
    {
        // Seed Roles
        var roles = new[] { "Admin", "AssetManager", "DepartmentHead", "Employee" };

        foreach (var role in roles)
        {
            if (!await roleManager.RoleExistsAsync(role))
            {
                await roleManager.CreateAsync(new IdentityRole(role));
            }
        }

        // Seed Users
        await CreateUserIfNotExists(userManager, "admin@company.com", "Admin123!", "Admin", "User", "IT", "Admin");

        await context.SaveChangesAsync();
    }

    private static async Task CreateUserIfNotExists(UserManager<ApplicationUser> userManager, string email, string password, string firstName, string lastName, string department, string role)
    {
        if (await userManager.FindByEmailAsync(email) == null)
        {
            var user = new ApplicationUser
            {
                UserName = email,
                Email = email,
                FirstName = firstName,
                LastName = lastName,
                Department = department,
                IsActive = true,
                EmailConfirmed = true
            };

            var result = await userManager.CreateAsync(user, password);
            if (result.Succeeded)
            {
                await userManager.AddToRoleAsync(user, role);
            }
        }
    }
}
