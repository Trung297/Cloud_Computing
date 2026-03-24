using CloudSaaS.Domain.Common;

namespace CloudSaaS.Domain.Entities;

public class MessageTemplate : BaseEntity, IMultiTenantEntity
{
    // Bắt buộc từ IMultiTenantEntity để cách ly dữ liệu giữa các công ty
    public Guid TenantId { get; set; }

    // Các trường dữ liệu nghiệp vụ
    public string Name { get; set; } = string.Empty;
    public string Type { get; set; } = "Email"; // "Email" hoặc "SMS"
    public string? Subject { get; set; }        // Tiêu đề (Chỉ dùng cho Email)
    public string Body { get; set; } = string.Empty;

    // Navigation Property: Để EF Core hiểu mối quan hệ với bảng Tenants
    public Tenant? Tenant { get; set; }
}