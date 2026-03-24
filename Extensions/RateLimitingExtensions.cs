using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;

namespace CloudSaaS.Api.Extensions;

public static class RateLimitingExtensions
{
    public static IServiceCollection AddCustomRateLimiting(this IServiceCollection services)
    {
        services.AddRateLimiter(options =>
        {
            // 1. Quy định mã HTTP trả về khi bị chặn (429 - Too Many Requests)
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

            // 2. Chăm chút UX: Trả về một JSON tường minh thay vì lỗi trắng màn hình
            options.OnRejected = async (context, token) =>
            {
                context.HttpContext.Response.ContentType = "application/json";
                var errorResponse = new 
                { 
                    message = "Hệ thống đang chịu tải. Vui lòng đợi 1 phút rồi bóp cò lại!", 
                    code = "RATE_LIMIT_EXCEEDED" 
                };
                
                await context.HttpContext.Response.WriteAsJsonAsync(errorResponse, cancellationToken: token);
            };

            // 3. Khai báo chiến thuật "CampaignRateLimit" (Fixed Window)
            options.AddPolicy("CampaignRateLimit", context =>
            {
                // Lấy IP của người dùng làm khóa định danh (Partition Key)
                // Nếu User ở đằng sau Nginx/LoadBalancer, ta có thể lấy header X-Forwarded-For
                var clientIp = context.Connection.RemoteIpAddress?.ToString() ?? "unknown-ip";

                return RateLimitPartition.GetFixedWindowLimiter(clientIp, _ =>
                    new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = 3, // Tối đa 3 phát bắn
                        Window = TimeSpan.FromMinutes(1), // Trong vòng 1 phút
                        QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                        QueueLimit = 0 // Vượt quota là từ chối ngay lập tức, KHÔNG cho xếp hàng
                    });
            });
        });

        return services;
    }
}