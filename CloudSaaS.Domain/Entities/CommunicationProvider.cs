using CloudSaaS.Domain.Common;

namespace CloudSaaS.Domain.Entities;

public class CommunicationProvider : BaseEntity, IMultiTenantEntity
{
    public Guid TenantId { get; set; }

    public string Name { get; set; } = string.Empty; // VD: "Tài khoản Twilio của tôi"
    
    public string ProviderType { get; set; } = string.Empty; // VD: "Twilio", "SendGrid", "AWS_SES"    
    public string ApiKey { get; set; } = string.Empty; 
    public string SenderAddress { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;

    // Navigation Property
    public Tenant? Tenant { get; set; }
}