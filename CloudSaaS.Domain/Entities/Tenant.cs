using CloudSaaS.Domain.Common;

namespace CloudSaaS.Domain.Entities;

public class Tenant : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string SubscriptionPlan { get; set; } = "Free"; // Free, Pro, Enterprise
    public bool IsActive { get; set; } = true;

    // Navigation Properties
    public ICollection<User> Users { get; set; } = new List<User>();
    public ICollection<Customer> Customers { get; set; } = new List<Customer>();
    public ICollection<Tag> Tags { get; set; } = new List<Tag>();
}