using CloudSaaS.Domain.Common;

namespace CloudSaaS.Domain.Entities;

public class Tag : BaseEntity, IMultiTenantEntity
{
    public Guid TenantId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string ColorCode { get; set; } = "#8A7650"; // Mã màu UI mặc định

    // Navigation Properties
    public Tenant? Tenant { get; set; }
    public ICollection<CustomerTag> CustomerTags { get; set; } = new List<CustomerTag>();
}