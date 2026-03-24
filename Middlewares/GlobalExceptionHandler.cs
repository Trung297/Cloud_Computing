using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace CloudSaaS.Api.Middlewares;

public class GlobalExceptionHandler : IExceptionHandler
{
    private readonly ILogger<GlobalExceptionHandler> _logger;

    public GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger)
    {
        _logger = logger;
    }

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        // 1. Ghi log đỏ chót ra Console/File để anh em Dev biết đường sửa
        _logger.LogError(exception, "[HỆ THỐNG CRASH] Lỗi chưa được xử lý: {Message}", exception.Message);

        // 2. Trả về cho Frontend một cục JSON chuẩn mực (ProblemDetails) thay vì sập trang
        var problemDetails = new ProblemDetails
        {
            Status = StatusCodes.Status500InternalServerError,
            Title = "Lỗi hệ thống máy chủ (Internal Server Error)",
            Detail = "Đã xảy ra sự cố không mong muốn. Đội ngũ kỹ thuật đã được thông báo.",
            Instance = httpContext.Request.Path
        };

        httpContext.Response.StatusCode = problemDetails.Status.Value;
        await httpContext.Response.WriteAsJsonAsync(problemDetails, cancellationToken);

        // Báo cho .NET biết: "Tao đã xử lý lỗi này rồi, không cần văng ra màn hình trắng nữa"
        return true; 
    }
}