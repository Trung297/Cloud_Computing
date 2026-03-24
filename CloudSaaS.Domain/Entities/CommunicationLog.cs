using CloudSaaS.Domain.Common;

namespace CloudSaaS.Domain.Entities;

public class CommunicationLog : BaseEntity, IMultiTenantEntity
{
    // Bắt buộc: Bảo vệ dữ liệu theo công ty
    public Guid TenantId { get; set; }

    // Thông tin người nhận
    public string RecipientName { get; set; } = string.Empty; // Khớp với "customerName" ở Frontend
    public string RecipientAddress { get; set; } = string.Empty; // Số ĐT hoặc Email

    // Thông tin mẫu tin nhắn
    public string TemplateName { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty; // "Email" hoặc "SMS"

    // Trạng thái cực kỳ quan trọng: Pending, Success, Failed
    public string Status { get; set; } = "Pending";
    
    // Ghi lại lỗi nếu gửi xịt (do sai API Key, API die...)
    public string? ErrorMessage { get; set; }

    public Tenant? Tenant { get; set; }
}