using CorporateAssetRequestAPI.Data;
using CorporateAssetRequestAPI.Extensions;
using CorporateAssetRequestAPI.Models;
using CorporateAssetRequestAPI.Services;
using CorporateAssetRequestAPI.Authorization; 
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using Microsoft.AspNetCore.Authorization; 
using System.Text;

var builder = WebApplication.CreateBuilder(args);


builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();


builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Corporate Asset Request API",
        Version = "v1",
        Description = "API for Corporate Asset Request Management System with Department-Based Authorization"
    });

    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "JWT Authorization header using the Bearer scheme",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer"
    });

    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            new string[] {}
        }
    });
});


builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseMySql(
        builder.Configuration.GetConnectionString("DockerConnection"),
        ServerVersion.AutoDetect(builder.Configuration.GetConnectionString("DockerConnection"))
    ));


builder.Services.AddIdentity<ApplicationUser, IdentityRole>(options =>
{
    options.Password.RequireDigit = true;
    options.Password.RequiredLength = 6;
    options.Password.RequireNonAlphanumeric = false;
    options.Password.RequireUppercase = false;
    options.Password.RequireLowercase = false;

    options.User.RequireUniqueEmail = true;
    options.SignIn.RequireConfirmedEmail = false;
})
.AddEntityFrameworkStores<ApplicationDbContext>()
.AddDefaultTokenProviders();


var jwtSettings = builder.Configuration.GetSection("JwtSettings");
var key = Encoding.UTF8.GetBytes(jwtSettings["Secret"]!);

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.RequireHttpsMetadata = false;
    options.SaveToken = true;
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(key),
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidIssuer = jwtSettings["Issuer"],
        ValidAudience = jwtSettings["Audience"],
        RequireExpirationTime = true,
        ValidateLifetime = true,
        ClockSkew = TimeSpan.Zero
    };
});


builder.Services.AddAuthorization(options =>
{
    
    options.AddPolicy("DepartmentBasedAccess", policy =>
        policy.Requirements.Add(new DepartmentBasedRequirement("DepartmentHead")));
   
    options.AddPolicy("AssetManagerAccess", policy =>
        policy.RequireRole("AssetManager", "Admin"));
    
   
    options.AddPolicy("CanApproveHighUrgencyRequests", policy =>
        policy.RequireAssertion(context =>
        {
            var role = context.User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value;
            return role == "DepartmentHead" || role == "AssetManager" || role == "Admin";
        }));
    
  
    options.AddPolicy("DepartmentRestrictedApproval", policy =>
        policy.RequireAssertion(context =>
        {
            var role = context.User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value;
            var department = context.User.FindFirst("department")?.Value;
            return (role == "DepartmentHead" && !string.IsNullOrEmpty(department)) ||
                   role == "AssetManager" || role == "Admin";
        }));

   
    options.AddPolicy("EmployeeAccess", policy =>
        policy.RequireRole("Employee", "DepartmentHead", "AssetManager", "Admin"));

  
    options.AddPolicy("AdminOnly", policy =>
        policy.RequireRole("Admin"));
});


builder.Services.AddScoped<IAuthorizationHandler, DepartmentAuthorizationHandler>();


builder.Services.AddScoped<IEmailService, EmailService>();
builder.Services.AddScoped<IAssetRequestService, AssetRequestService>();
builder.Services.AddScoped<IInventoryService, InventoryService>();
builder.Services.AddScoped<INotificationService, NotificationService>();
builder.Services.AddScoped<IAuditService, AuditService>();
builder.Services.AddScoped<IReportService, ReportService>();


builder.Services.AddScoped<IAuthorizationService, DefaultAuthorizationService>();


builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReactApp", policy =>
    {
        policy.WithOrigins("http://localhost:3000", "https://localhost:3000")
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

var app = builder.Build();


app.UseSwagger();
app.UseSwaggerUI(c =>
{
    c.SwaggerEndpoint("/swagger/v1/swagger.json", "Corporate Asset Request API v1");
    c.RoutePrefix = string.Empty;
    c.DocExpansion(Swashbuckle.AspNetCore.SwaggerUI.DocExpansion.None);
    c.DefaultModelsExpandDepth(-1); 
});

app.UseHttpsRedirection();
app.UseCors("AllowReactApp");


app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();


using (var scope = app.Services.CreateScope())
{
    var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
    var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();

    await context.Database.EnsureCreatedAsync();
    await SeedData.Initialize(context, userManager, roleManager);
}


Console.WriteLine("Corporate Asset Request API Started");
Console.WriteLine("Department-Based Authorization: ENABLED");
Console.WriteLine("Available Policies:");
Console.WriteLine("   - DepartmentBasedAccess: Department Heads see only their dept requests");
Console.WriteLine("   - AssetManagerAccess: Asset Managers see all departments");
Console.WriteLine("   - CanApproveHighUrgencyRequests: Approve high priority requests");
Console.WriteLine("   - DepartmentRestrictedApproval: Department-restricted approvals");
Console.WriteLine("Swagger UI: Available at root URL");

app.Run();
