namespace CloudSaaS.Application.Interfaces;

public interface ICurrentTenantService
{
    // Lấy TenantId từ JWT Token của request hiện tại
    Guid? TenantId { get; }
}