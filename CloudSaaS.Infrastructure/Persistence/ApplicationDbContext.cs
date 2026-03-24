using Microsoft.EntityFrameworkCore;
using CloudSaaS.Domain.Entities;
using CloudSaaS.Domain.Common;
using CloudSaaS.Application.Interfaces;

namespace CloudSaaS.Infrastructure.Persistence;

public class ApplicationDbContext : DbContext
{
    private readonly ICurrentTenantService _currentTenantService;

    // Inject DbContextOptions và ICurrentTenantService vào
    public ApplicationDbContext(
        DbContextOptions<ApplicationDbContext> options,
        ICurrentTenantService currentTenantService) : base(options)
    {
        _currentTenantService = currentTenantService;
    }

    // Khai báo các bảng trong Database
    public DbSet<Tenant> Tenants => Set<Tenant>();
    public DbSet<User> Users => Set<User>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Tag> Tags => Set<Tag>();
    public DbSet<CustomerTag> CustomerTags => Set<CustomerTag>();

    // BƯỚC 2.1: THÊM DBSET MỚI TẠI ĐÂY
    public DbSet<MessageTemplate> MessageTemplates => Set<MessageTemplate>();
    public DbSet<CommunicationProvider> CommunicationProviders => Set<CommunicationProvider>();
    public DbSet<CommunicationLog> CommunicationLogs => Set<CommunicationLog>();
    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        // 1. Cấu hình khóa chính kép cho bảng trung gian N-N
        builder.Entity<CustomerTag>()
            .HasKey(ct => new { ct.CustomerId, ct.TagId });

        // --- BỔ SUNG ĐOẠN NÀY ĐỂ FIX LỖI CASCADE PATH ---
        builder.Entity<CustomerTag>()
            .HasOne(ct => ct.Customer)
            .WithMany(c => c.CustomerTags)
            .HasForeignKey(ct => ct.CustomerId)
            .OnDelete(DeleteBehavior.Restrict); 

        builder.Entity<CustomerTag>()
            .HasOne(ct => ct.Tag)
            .WithMany(t => t.CustomerTags)
            .HasForeignKey(ct => ct.TagId)
            .OnDelete(DeleteBehavior.Restrict);
        // -------------------------------------------------

        // 2. TẤM KHIÊN BẢO VỆ (GLOBAL QUERY FILTER)
        // Bất cứ câu lệnh LINQ nào gọi tới các bảng này, EF Core sẽ tự động chèn thêm điều kiện WHERE
        builder.Entity<User>().HasQueryFilter(e => !_currentTenantService.TenantId.HasValue || e.TenantId == _currentTenantService.TenantId);
        builder.Entity<Customer>().HasQueryFilter(e => !_currentTenantService.TenantId.HasValue || e.TenantId == _currentTenantService.TenantId);
        builder.Entity<Tag>().HasQueryFilter(e => !_currentTenantService.TenantId.HasValue || e.TenantId == _currentTenantService.TenantId);
        builder.Entity<CommunicationLog>().HasQueryFilter(e => !_currentTenantService.TenantId.HasValue || e.TenantId == _currentTenantService.TenantId);
        // BƯỚC 2.2: BỔ SUNG TẤM KHIÊN BẢO VỆ VÀ ĐÁNH INDEX CHO BẢNG MỚI
        // -------------------------------------------------
        builder.Entity<MessageTemplate>().HasQueryFilter(e => !_currentTenantService.TenantId.HasValue || e.TenantId == _currentTenantService.TenantId);
        builder.Entity<MessageTemplate>().HasIndex(e => e.TenantId);
        // -------------------------------------------------

        builder.Entity<CommunicationProvider>().HasQueryFilter(e => !_currentTenantService.TenantId.HasValue || e.TenantId == _currentTenantService.TenantId);
        builder.Entity<CustomerTag>().HasQueryFilter(ct => !_currentTenantService.TenantId.HasValue || ct.Customer!.TenantId == _currentTenantService.TenantId);
        // 3. TỐI ƯU HIỆU NĂNG (INDEXING CHO MULTI-TENANT) - Bổ sung lại đoạn này!
        builder.Entity<User>().HasIndex(e => e.TenantId);
        builder.Entity<Customer>().HasIndex(e => e.TenantId);
        builder.Entity<Tag>().HasIndex(e => e.TenantId);    
        builder.Entity<CommunicationProvider>().HasIndex(e => e.TenantId);
        builder.Entity<CommunicationLog>().HasIndex(e => e.TenantId);
    }

    // 3. TỰ ĐỘNG HÓA GÁN DỮ LIỆU KHI LƯU (SAVE CHANGES)
    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        foreach (var entry in ChangeTracker.Entries<BaseEntity>())
        {
            switch (entry.State)
            {
                case EntityState.Added:
                    entry.Entity.CreatedAt = DateTime.UtcNow; // Tự động lấy giờ Cloud
                    
                    // Nếu là bảng của khách thuê, tự động ép TenantId vào, Dev không cần gõ bằng tay
                    if (entry.Entity is IMultiTenantEntity multiTenantEntity && _currentTenantService.TenantId.HasValue)
                    {
                        multiTenantEntity.TenantId = _currentTenantService.TenantId.Value;
                    }
                    break;
                    
                case EntityState.Modified:
                    entry.Entity.UpdatedAt = DateTime.UtcNow;
                    break;
            }
        }

        return base.SaveChangesAsync(cancellationToken);
    }
}