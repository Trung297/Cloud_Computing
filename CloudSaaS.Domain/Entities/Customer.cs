using CloudSaaS.Domain.Common;

namespace CloudSaaS.Domain.Entities;

public class Customer : BaseEntity, IMultiTenantEntity
{
    public Guid TenantId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;

    // Navigation Properties
    public Tenant? Tenant { get; set; }
    public ICollection<CustomerTag> CustomerTags { get; set; } = new List<CustomerTag>();
}