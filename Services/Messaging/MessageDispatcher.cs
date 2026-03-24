using CloudSaaS.Application.Interfaces;
using CloudSaaS.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace CloudSaaS.Api.Services.Messaging;

public class MessageDispatcher
{
    private readonly ApplicationDbContext _context;
    private readonly IServiceProvider _serviceProvider;
    private readonly ILogger<MessageDispatcher> _logger;
    private readonly IEncryptionService _encryptionService;

    public MessageDispatcher(
        ApplicationDbContext context, 
        IServiceProvider serviceProvider, 
        ILogger<MessageDispatcher> logger,
        IEncryptionService encryptionService)
    {
        _context = context;
        _serviceProvider = serviceProvider;
        _logger = logger;
        _encryptionService = encryptionService;
    }

    public async Task<bool> DispatchAsync(Guid tenantId, string recipient, string templateType, string subject, string content)
    {
        // 1. Ánh xạ Loại tin nhắn (SMS/Email) sang Loại Provider tương ứng
        // Tương lai nếu có Zalo ZNS hay Mailgun, chỉ cần mở rộng switch này
        var expectedProviderType = templateType switch
        {
            "Email" => "AWS_SES",
            "SMS" => "Twilio",
            _ => throw new ArgumentException($"Loại template không được hỗ trợ: {templateType}")
        };

        // 2. TÌM PROVIDER TRONG MÔI TRƯỜNG BACKGROUND JOB (Không có Token)
        // Bắt buộc dùng IgnoreQueryFilters vì BackgroundJob không có Context của User
        var providerConfig = await _context.CommunicationProviders
            .IgnoreQueryFilters()
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.TenantId == tenantId 
                                   && p.IsActive 
                                   && p.ProviderType == expectedProviderType);

        if (providerConfig == null)
        {
            _logger.LogWarning($"[Dispatch] Bỏ qua gửi tin: Tenant {tenantId} chưa cấu hình hoặc chưa kích hoạt API Key cho {expectedProviderType}.");
            return false;
        }

        // 3. 🔓 GIẢI MÃ (DECRYPT) API KEY BẢO MẬT
        string decryptedApiKey;
        try
        {
            decryptedApiKey = _encryptionService.Decrypt(providerConfig.ApiKey);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, $"[Dispatch] LỖI NGHIÊM TRỌNG: Không thể giải mã API Key của Tenant {tenantId}. Có thể Key bị thao túng dưới DB.");
            return false;
        }

        // 4. KÍCH HOẠT VŨ KHÍ GỬI TIN BẰNG KEYED SERVICE CỦA .NET 9
        try 
        {
            var sender = _serviceProvider.GetRequiredKeyedService<IMessageSender>(providerConfig.ProviderType);
            
            // 🟢 TRUYỀN THÊM SENDER ADDRESS TỪ DATABASE XUỐNG
            return await sender.SendAsync(recipient, subject, content, decryptedApiKey, providerConfig.SenderAddress);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, $"[Dispatch] Hệ thống chưa đăng ký KeyedService cho loại {providerConfig.ProviderType}.");
            return false;
        }
    }
}