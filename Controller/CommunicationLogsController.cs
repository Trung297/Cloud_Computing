using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CloudSaaS.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;

namespace CloudSaaS.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class CommunicationLogsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public CommunicationLogsController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetLogs([FromQuery] string? search)
    {
        // 1. Khởi tạo Query không khóa RAM (AsNoTracking)
        var query = _context.CommunicationLogs.AsNoTracking();

        // 2. Logic Search (Đã chuyển từ Client xuống Server!)
        if (!string.IsNullOrWhiteSpace(search))
        {
            query = query.Where(l => 
                l.RecipientName.Contains(search) || 
                l.TemplateName.Contains(search));
        }

        // 3. Phân trang / Giới hạn số lượng (Chỉ lấy 50 dòng mới nhất để bảng UI không bị đơ)
        var logs = await query
            .OrderByDescending(l => l.CreatedAt)
            .Take(50)
            .Select(l => new 
            {
                // Map Data sao cho KHỚP 100% với tên biến mà Frontend React đang chờ
                id = l.Id.ToString().Substring(0, 8), // Rút gọn ID cho đẹp giống "LOG-5000"
                customerName = l.RecipientName,
                templateName = l.TemplateName,
                type = l.Type,
                status = l.Status,
                timestamp = l.CreatedAt
            })
            .ToListAsync();

        return Ok(logs);
    }
}