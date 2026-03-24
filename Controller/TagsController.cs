using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CloudSaaS.Infrastructure.Persistence;
using CloudSaaS.Domain.Entities;
using Microsoft.AspNetCore.Authorization;

namespace CloudSaaS.Api.Controllers;

[Authorize] // Vẫn phải có thẻ ra vào (Token)
[ApiController]
[Route("api/[controller]")]
public class TagsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public TagsController(ApplicationDbContext context)
    {
        _context = context;
    }

    // 1. Lấy danh sách toàn bộ Tags (Thường Tags có số lượng ít nên không cần phân trang)
    [HttpGet]
    public async Task<IActionResult> GetTags()
    {
        var tags = await _context.Tags
            .OrderByDescending(t => t.CreatedAt)
            .ToListAsync();
            
        return Ok(tags);
    }

    // 2. Tạo mới một Tag
    [HttpPost]
    public async Task<IActionResult> CreateTag([FromBody] TagDto request)
    {
        var newTag = new Tag
        {
            Name = request.Name,
            ColorCode = request.ColorCode ?? "#000000" // Mặc định màu đen nếu người dùng không chọn màu
        };

        _context.Tags.Add(newTag);
        await _context.SaveChangesAsync();

        return Ok(newTag);
    }

    // 3. Sửa Tag
    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateTag(Guid id, [FromBody] TagDto request)
    {
        var tag = await _context.Tags.FirstOrDefaultAsync(t => t.Id == id);

        if (tag == null)
        {
            return NotFound(new { message = "Không tìm thấy Nhãn dán hoặc bạn không có quyền." });
        }

        tag.Name = request.Name;
        tag.ColorCode = request.ColorCode ?? tag.ColorCode;

        _context.Tags.Update(tag);
        await _context.SaveChangesAsync();

        return Ok(tag);
    }

    // 4. Xóa Tag
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteTag(Guid id)
    {
        var tag = await _context.Tags.FirstOrDefaultAsync(t => t.Id == id);

        if (tag == null)
        {
            return NotFound(new { message = "Không tìm thấy Nhãn dán hoặc bạn không có quyền." });
        }

        _context.Tags.Remove(tag);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Xóa Nhãn dán thành công." });
    }
}

// DTO dùng chung cho cả Tạo mới và Sửa
public class TagDto
{
    public string Name { get; set; } = string.Empty;
    public string? ColorCode { get; set; }
}