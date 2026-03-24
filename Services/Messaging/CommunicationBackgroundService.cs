using Microsoft.EntityFrameworkCore;
using CloudSaaS.Infrastructure.Persistence;
using CloudSaaS.Domain.Entities;
namespace CloudSaaS.Api.Services.Messaging;

// Kế thừa BackgroundService của ASP.NET Core
public class CommunicationBackgroundService : BackgroundService
{
    private readonly IServiceProvider _serviceProvider;
    private readonly ILogger<CommunicationBackgroundService> _logger;

    public CommunicationBackgroundService(IServiceProvider serviceProvider, ILogger<CommunicationBackgroundService> logger)
    {
        _serviceProvider = serviceProvider;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("[BackgroundJob] Cỗ máy gửi tin nhắn ngầm đã khởi động!");

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await ProcessPendingLogsAsync(stoppingToken);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "[BackgroundJob] Lỗi không mong muốn trong lúc cày cuốc.");
            }

            // Nghỉ 5 giây trước khi quét mẻ tiếp theo để Database không bị kiệt sức
            await Task.Delay(TimeSpan.FromSeconds(5), stoppingToken);
        }
    }

    private async Task ProcessPendingLogsAsync(CancellationToken stoppingToken)
    {
        using var scope = _serviceProvider.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var dispatcher = scope.ServiceProvider.GetRequiredService<MessageDispatcher>();

        List<CommunicationLog> pendingLogs;

        // 🛡️ BƯỚC 1: MỞ GIAO DỊCH BẰNG TAY ĐỂ GIỮ KHÓA (LOCK)
        using (var transaction = await dbContext.Database.BeginTransactionAsync(stoppingToken))
        {
            pendingLogs = await dbContext.CommunicationLogs
                .FromSqlRaw(@"
                    SELECT TOP 20 * FROM CommunicationLogs WITH (UPDLOCK, READPAST) 
                    WHERE Status = 'Pending' 
                    ORDER BY CreatedAt ASC")
                .IgnoreQueryFilters()
                .ToListAsync(stoppingToken);

            if (!pendingLogs.Any()) return;

            _logger.LogInformation($"[BackgroundJob] Bắt được {pendingLogs.Count} tin nhắn chờ gửi. Đang khóa (Lock) thành công.");

            // Đổi trạng thái ngay bên trong Giao dịch để xí chỗ
            foreach (var log in pendingLogs)
            {
                log.Status = "Processing";
            }
            await dbContext.SaveChangesAsync(stoppingToken);

            // Chốt giao dịch: Lúc này DB thực sự cập nhật chữ 'Processing' và NHẢ KHÓA.
            // Các server khác quét vào sẽ không thấy chữ 'Pending' nữa, hoàn toàn an toàn!
            await transaction.CommitAsync(stoppingToken);
        }

        // 🚀 BƯỚC 2: XỬ LÝ GỬI THẬT (Nằm ngoài Transaction để không làm treo Database)
        foreach (var log in pendingLogs)
        {
            try
            {
                var isSuccess = await dispatcher.DispatchAsync(
                    log.TenantId, 
                    log.RecipientAddress, 
                    log.Type, 
                    "SaaS Notification", 
                    $"Xin chào {log.RecipientName}, đây là tin nhắn từ hệ thống."
                );

                log.Status = isSuccess ? "Success" : "Failed";
                if (!isSuccess) log.ErrorMessage = "Nhà cung cấp từ chối kết nối hoặc API Key sai.";
            }
            catch (Exception ex)
            {
                log.Status = "Failed";
                log.ErrorMessage = ex.Message;
            }
        }

        // 💾 BƯỚC 3: LƯU TRẠNG THÁI CUỐI CÙNG
        await dbContext.SaveChangesAsync(stoppingToken);
        _logger.LogInformation($"[BackgroundJob] Đã xử lý xong lô {pendingLogs.Count} tin nhắn.");
    }
}