using CloudSaaS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using BCrypt.Net;

namespace CloudSaaS.Infrastructure.Persistence;

public static class ApplicationDbContextSeed
{
    public static async Task SeedAsync(ApplicationDbContext context, ILogger logger)
    {
        try
        {
            // 1. Kiểm tra xem bảng Tenants đã có dữ liệu chưa
            if (!await context.Tenants.AnyAsync())
            {
                logger.LogInformation("Bắt đầu khởi tạo Seed Data cho Database...");

                // 2. Tạo Tenant Mặc Định (Dùng đúng chuỗi Guid mà chúng ta đã fix cho Frontend)
                var defaultTenant = new Tenant
                {
                    Id = Guid.Parse("11111111-1111-1111-1111-111111111111"),
                    Name = "Công ty TNHH Mặc Định",
                    SubscriptionPlan = "Premium",
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                };

                await context.Tenants.AddAsync(defaultTenant);

                // 3. Tạo User Admin cho Tenant này
                var adminUser = new User
                {
                    Id = Guid.NewGuid(),
                    TenantId = defaultTenant.Id,
                    Email = "admin@cloudsaas.com",
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin@123!"), // Mã hóa mật khẩu an toàn
                    Role = "Admin",
                    CreatedAt = DateTime.UtcNow
                };

                await context.Users.AddAsync(adminUser);

                // 4. Lưu xuống DB
                await context.SaveChangesAsync();
                
                logger.LogInformation("Tạo Seed Data thành công! Email: admin@cloudsaas.com | Pass: Admin@123!");
            }
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Đã xảy ra lỗi trong quá trình tự động tạo Seed Data.");
            throw;
        }
    }
}