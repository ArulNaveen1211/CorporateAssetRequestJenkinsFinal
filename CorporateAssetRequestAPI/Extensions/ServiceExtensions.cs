using Microsoft.EntityFrameworkCore;

namespace CorporateAssetRequestAPI.Extensions;

public static class ServiceExtensions
{
    public static void ConfigureMySqlContext(this IServiceCollection services, IConfiguration config)
    {
        var connectionString = config.GetConnectionString("DefaultConnection");
        services.AddDbContext<Data.ApplicationDbContext>(o => 
            o.UseMySql(connectionString, ServerVersion.AutoDetect(connectionString)));
    }
}
