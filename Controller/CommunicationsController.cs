using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CloudSaaS.Infrastructure.Persistence;
using CloudSaaS.Domain.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.RateLimiting;

namespace CloudSaaS.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class CommunicationsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public CommunicationsController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpPost("send")]
    [EnableRateLimiting("CampaignRateLimit")]
    public async Task<IActionResult> SendCampaign([FromBody] SendCampaignDto request)
    {
        // 1. RÚT MẪU TIN NHẮN TỪ KHO
        var template = await _context.MessageTemplates
            .FirstOrDefaultAsync(t => t.Id == request.TemplateId);

        if (template == null)
        {
            return NotFound(new { message = "Mẫu tin nhắn không tồn tại hoặc bạn không có quyền truy cập." });
        }

        // 2. QUÉT DANH SÁCH KHÁCH HÀNG (Tự động bị giới hạn bởi Global Query Filter)
        var customersQuery = _context.Customers.AsQueryable();

        if (request.Audience != "All")
        {
            // Nếu Frontend gửi "VIP Tags", ta sẽ filter những Customer có Tag là VIP
            customersQuery = customersQuery.Where(c => c.CustomerTags.Any(ct => ct.Tag != null && ct.Tag.Name.Contains("VIP")));
        }

        var targetCustomers = await customersQuery.ToListAsync();

        if (!targetCustomers.Any())
        {
            return BadRequest(new { message = "Không tìm thấy khách hàng nào phù hợp với đối tượng đã chọn." });
        }

        // 3. ĐƯA VÀO HÀNG ĐỢI (TẠO LOG PENDING)
        var logs = new List<CommunicationLog>();
        
        foreach (var customer in targetCustomers)
        {
            // Rút trích đúng địa chỉ (Email hay SĐT) dựa trên loại Template
            var recipientAddress = template.Type == "Email" ? customer.Email : customer.PhoneNumber;

            if (string.IsNullOrWhiteSpace(recipientAddress)) continue; // Bỏ qua nếu khách hàng thiếu thông tin

            logs.Add(new CommunicationLog
            {
                RecipientName = customer.FullName,
                RecipientAddress = recipientAddress,
                TemplateName = template.Name,
                Type = template.Type,
                Status = "Pending" 
                // TenantId sẽ tự động được EF Core tiêm vào nhờ hàm SaveChangesAsync() đã override!
            });
        }

        if (!logs.Any())
        {
            return BadRequest(new { message = "Danh sách khách hàng được chọn thiếu số điện thoại hoặc email hợp lệ." });
        }

        _context.CommunicationLogs.AddRange(logs);
        await _context.SaveChangesAsync();

        // 🚨 TODO: Tại đây sẽ là nơi kích hoạt Nhịp 3 (Background Job) để xử lý đống log "Pending" này.

        return Ok(new { 
            message = $"Thành công! Đã đưa {logs.Count} tin nhắn vào hàng đợi xử lý.",
            processedCount = logs.Count
        });
    }
}

// DTO hứng dữ liệu từ file CommunicationLogs.jsx của React
public class SendCampaignDto
{
    public Guid TemplateId { get; set; }
    public string Audience { get; set; } = "All";
    public string Provider { get; set; } = "Auto";
}