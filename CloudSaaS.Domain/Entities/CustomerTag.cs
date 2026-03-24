namespace CloudSaaS.Domain.Entities;

public class CustomerTag
{
    public Guid CustomerId { get; set; }
    public Customer? Customer { get; set; }

    public Guid TagId { get; set; }
    public Tag? Tag { get; set; }
}