using System.Security.Claims;
using CloudSaaS.Application.Interfaces;

namespace CloudSaaS.Api.Services;

public class CurrentTenantService : ICurrentTenantService
{
    private readonly IHttpContextAccessor _httpContextAccessor;

    // Inject IHttpContextAccessor để có thể đọc được Request hiện tại
    public CurrentTenantService(IHttpContextAccessor httpContextAccessor)
    {
        _httpContextAccessor = httpContextAccessor;
    }

    public Guid? TenantId
    {
        get
        {
            // Trích xuất User (ClaimsPrincipal) từ HttpContext
            var user = _httpContextAccessor.HttpContext?.User;

            if (user == null || !user.Identity!.IsAuthenticated)
            {
                return null; // Khách chưa đăng nhập hoặc request nội bộ không có token
            }

            // Tìm Claim có tên là "tenantId" (chúng ta sẽ thiết lập khi cấp JWT Token)
            var tenantIdClaim = user.FindFirst("tenantId")?.Value;

            if (Guid.TryParse(tenantIdClaim, out var tenantId))
            {
                return tenantId;
            }

            return null; // Token không chứa TenantId hợp lệ
        }
    }
}