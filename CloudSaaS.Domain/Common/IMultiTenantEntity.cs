namespace CloudSaaS.Domain.Common;

public interface IMultiTenantEntity
{
    Guid TenantId { get; set; }
}