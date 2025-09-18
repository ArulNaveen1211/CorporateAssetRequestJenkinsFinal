using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

namespace CorporateAssetRequestAPI.Authorization
{
       public class DepartmentBasedRequirement : IAuthorizationRequirement
    {
        public string RequiredRole { get; }
        
        public DepartmentBasedRequirement(string requiredRole)
        {
            RequiredRole = requiredRole;
        }
    }

    public class DepartmentAuthorizationHandler : AuthorizationHandler<DepartmentBasedRequirement>
    {
        protected override Task HandleRequirementAsync(
            AuthorizationHandlerContext context, 
            DepartmentBasedRequirement requirement)
        {
            var userRole = context.User.FindFirst(ClaimTypes.Role)?.Value;
            var userDepartment = context.User.FindFirst("department")?.Value;

         
            if (userRole == "AssetManager" || userRole == "Admin")
            {
                context.Succeed(requirement);
                return Task.CompletedTask;
            }

            
            if (userRole == "DepartmentHead" && !string.IsNullOrEmpty(userDepartment))
            {
                context.Succeed(requirement);
                return Task.CompletedTask;
            }

            return Task.CompletedTask;
        }
    }
}
