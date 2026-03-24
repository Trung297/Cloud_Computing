using CloudSaaS.Domain.Common;

namespace CloudSaaS.Domain.Entities;

// Kế thừa BaseEntity và bị "trói" bởi IMultiTenantEntity
public class User : BaseEntity, IMultiTenantEntity 
{
    public Guid TenantId { get; set; }
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string Role { get; set; } = "Agent"; // Admin, Agent

    // Navigation Property
    public Tenant? Tenant { get; set; }
}