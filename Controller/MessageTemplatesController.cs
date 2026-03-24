using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CloudSaaS.Infrastructure.Persistence;
using CloudSaaS.Domain.Entities;
using Microsoft.AspNetCore.Authorization;

namespace CloudSaaS.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class MessageTemplatesController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public MessageTemplatesController(ApplicationDbContext context)
    {
        _context = context;
    }

    // 1. Lấy danh sách toàn bộ Mẫu tin nhắn của Tenant hiện tại
    [HttpGet]
    public async Task<IActionResult> GetTemplates()
    {
        var templates = await _context.MessageTemplates
            .AsNoTracking() // <--- THÊM DÒNG NÀY ĐỂ TỐI ƯU RAM CHUẨN CLOUD
            .OrderByDescending(t => t.CreatedAt)
            .ToListAsync();
            
        return Ok(templates);
    }

    // 2. Tạo Mẫu tin nhắn mới
    [HttpPost]
    public async Task<IActionResult> CreateTemplate([FromBody] MessageTemplateDto request)
    {
        // Kiểm tra logic cơ bản
        if (request.Type != "Email" && request.Type != "SMS")
        {
            return BadRequest(new { message = "Loại mẫu tin nhắn chỉ được là 'Email' hoặc 'SMS'." });
        }

        var template = new MessageTemplate
        {
            Name = request.Name,
            Type = request.Type,
            Subject = request.Subject,
            Body = request.Body
            // TenantId sẽ tự động được gán bởi DbContext Interceptor!
        };

        _context.MessageTemplates.Add(template);
        await _context.SaveChangesAsync();

        return Ok(template);
    }

    // 3. Sửa Mẫu tin nhắn
    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateTemplate(Guid id, [FromBody] MessageTemplateDto request)
    {
        // FirstOrDefaultAsync kết hợp Global Query Filter giúp chống hacker sửa template của công ty khác
        var template = await _context.MessageTemplates.FirstOrDefaultAsync(t => t.Id == id);

        if (template == null)
        {
            return NotFound(new { message = "Không tìm thấy mẫu tin nhắn hoặc bạn không có quyền." });
        }

        template.Name = request.Name;
        template.Type = request.Type;
        template.Subject = request.Subject;
        template.Body = request.Body;

        _context.MessageTemplates.Update(template);
        await _context.SaveChangesAsync();

        return Ok(template);
    }

    // 4. Xóa Mẫu tin nhắn
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteTemplate(Guid id)
    {
        var template = await _context.MessageTemplates.FirstOrDefaultAsync(t => t.Id == id);

        if (template == null)
        {
            return NotFound(new { message = "Không tìm thấy mẫu tin nhắn hoặc bạn không có quyền." });
        }

        _context.MessageTemplates.Remove(template);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Xóa mẫu tin nhắn thành công." });
    }
}

// DTO dùng để nhận dữ liệu từ Frontend
public class MessageTemplateDto
{
    public string Name { get; set; } = string.Empty; // VD: "Chúc mừng sinh nhật VIP"
    public string Type { get; set; } = "Email";      // "Email" hoặc "SMS"
    public string? Subject { get; set; }             // Tiêu đề Email (SMS thì để null)
    public string Body { get; set; } = string.Empty; // Nội dung chứa biến: "Chào {{CustomerName}}, ..."
}