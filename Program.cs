using Serilog;
using Scalar.AspNetCore;
using CloudSaaS.Api.Extensions;
using CloudSaaS.Infrastructure.Persistence;
using CloudSaaS.Api.Services.Security;
using CloudSaaS.Api.Middlewares;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using HealthChecks.UI.Client;
using Microsoft.EntityFrameworkCore;

Log.Logger = new LoggerConfiguration().WriteTo.Console().CreateBootstrapLogger();

try
{
    Log.Information("Starting up the Cloud SaaS Web API...");
    var builder = WebApplication.CreateBuilder(args);

    // 1. SERILOG
    builder.Host.UseSerilog((context, services, configuration) => configuration
        .ReadFrom.Configuration(context.Configuration)
        .ReadFrom.Services(services)
        .Enrich.FromLogContext()
        .WriteTo.Console()
        .WriteTo.File("Logs/log-.txt", rollingInterval: RollingInterval.Day));

    // 2. LẤY CHÌA KHÓA TỪ AWS SECRETS MANAGER
    var systemSecrets = await AwsSecretsManagerHelper.GetSystemSecretsAsync();
    builder.Configuration["JwtSettings:Secret"] = systemSecrets["JwtSecret"];

    // 3. KÉO CÁC NGĂN KÉO DEPENDENCY INJECTION RA SỬ DỤNG
    builder.Services.AddControllers();
    builder.Services.AddOpenApi();
    builder.Services.AddHttpContextAccessor();

    // 🔥 ĐÃ FIX: Gộp chung API Rate Limiting & CORS (1 Policy duy nhất, gọn gàng)
    builder.Services.AddCustomRateLimiting();
    builder.Services.AddCors(options =>
    {
        options.AddPolicy("AllowAllFrontends", policy =>
        {
            policy.WithOrigins(
                    "http://localhost:5173", // Cho lúc bạn Frontend code ở nhà
                    "http://cloudsaas-frontend-team9-2026.s3-website-ap-southeast-2.amazonaws.com", // Cho lúc lên S3
                    "http://group-9.compsci.studio.s3-website-ap-southeast-2.amazonaws.com", // Link S3 gốc
                    "http://group-9.compsci.studio" // Tên miền xịn (phòng hờ lớp trưởng trỏ xong)
                  )
                  .AllowAnyMethod()
                  .AllowAnyHeader();
        });
    });

    // 4. GỌI CÁC EXTENSION VỪA VIẾT (Siêu gọn)
    builder.Services.AddDatabaseAndHealthChecks(systemSecrets["DefaultConnection"]);
    builder.Services.AddSecurityAndAuthentication(systemSecrets["JwtSecret"], systemSecrets["EncryptionKey"]);
    builder.Services.AddMessagingCore();

    // 5. KÍCH HOẠT LƯỚI HỨNG LỖI TOÀN CỤC (.NET 9 Style)
    builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
    builder.Services.AddProblemDetails();

    var app = builder.Build();

    // 6. SEED DATA TỰ ĐỘNG
    using (var scope = app.Services.CreateScope())
    {
        var services = scope.ServiceProvider;
        try
        {
            var context = services.GetRequiredService<ApplicationDbContext>();
            await context.Database.MigrateAsync();
            await ApplicationDbContextSeed.SeedAsync(context, services.GetRequiredService<ILogger<Program>>());
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Lỗi khi khởi tạo Database hoặc Seed Data.");
        }
    }

    // 7. HTTP PIPELINE MIDDLEWARE (THỨ TỰ CỰC KỲ QUAN TRỌNG)
    app.UseSerilogRequestLogging();

    // Lưới hứng lỗi phải đặt lên đầu tiên để bắt mọi lỗi của các luồng phía sau
    app.UseExceptionHandler();

    if (app.Environment.IsDevelopment())
    {
        app.MapOpenApi();
        app.MapScalarApiReference();
    }

    //app.UseHttpsRedirection();

    // 🔥 ĐÃ FIX: Thêm UseRouting explicit để định tuyến trước khi check CORS
    app.UseRouting(); 

    app.UseRateLimiter();

    // 🔥 ĐÃ FIX: Chỉ gọi 1 cái giấy thông hành tổng ở ngay trên Authentication
    app.UseCors("AllowAllFrontends");

    app.UseAuthentication();
    app.UseAuthorization();

    app.MapControllers();

    // Cấu hình UI cho Health Check
    app.MapHealthChecks("/health", new HealthCheckOptions
    {
        ResponseWriter = UIResponseWriter.WriteHealthCheckUIResponse
    });

    app.Run();
}
catch (Exception ex)
{
    Log.Fatal(ex, "The application failed to start correctly.");
}
finally
{
    Log.CloseAndFlush();
}