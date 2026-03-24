using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Microsoft.EntityFrameworkCore;
using CloudSaaS.Infrastructure.Persistence;
using CloudSaaS.Api.Services;
using CloudSaaS.Api.Services.Messaging;
using CloudSaaS.Api.Services.Security;
using CloudSaaS.Application.Interfaces;
using CloudSaaS.Infrastructure.Security;

namespace CloudSaaS.Api.Extensions;

public static class DependencyInjectionSetup
{
    // 1. NGĂN KÉO: DATABASE & HEALTH CHECKS
    public static IServiceCollection AddDatabaseAndHealthChecks(this IServiceCollection services, string connectionString)
    {
        services.AddDbContext<ApplicationDbContext>(options =>
            options.UseSqlServer(connectionString));

        services.AddHealthChecks()
            .AddDbContextCheck<ApplicationDbContext>(name: "Database (SQL Server)", tags: new[] { "db", "sql" });

        return services;
    }

    // 2. NGĂN KÉO: SECURITY (JWT & MÃ HÓA AES)
    public static IServiceCollection AddSecurityAndAuthentication(this IServiceCollection services, string jwtSecret, string encryptionKey)
    {
        services.AddSingleton<IEncryptionService>(new AesEncryptionService(encryptionKey));

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
                    ValidateIssuer = false,
                    ValidateAudience = false,
                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.Zero
                };
            });

        return services;
    }

    // 3. NGĂN KÉO: VIỄN THÔNG (MESSAGING CORE)
    public static IServiceCollection AddMessagingCore(this IServiceCollection services)
    {
        services.AddScoped<ICurrentTenantService, CurrentTenantService>();
        services.AddScoped<MessageDispatcher>();
        
        // Đăng ký Keyed Services
        services.AddKeyedScoped<IMessageSender, AwsSesSender>("AWS_SES");
        services.AddKeyedScoped<IMessageSender, TwilioSender>("Twilio");
        
        // Chạy ngầm Background Job
        services.AddHostedService<CommunicationBackgroundService>();

        return services;
    }
}