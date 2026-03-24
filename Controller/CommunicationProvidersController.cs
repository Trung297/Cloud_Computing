using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CloudSaaS.Infrastructure.Persistence;
using CloudSaaS.Domain.Entities;
using Microsoft.AspNetCore.Authorization;
using CloudSaaS.Application.Interfaces;
using CloudSaaS.Application.DTOs;

namespace CloudSaaS.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class CommunicationProvidersController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly IEncryptionService _encryptionService;

    public CommunicationProvidersController(ApplicationDbContext context, IEncryptionService encryptionService)
    {
        _context = context;
        _encryptionService = encryptionService;
    }

    [HttpGet]
    public async Task<IActionResult> GetProviders()
    {
        var providers = await _context.CommunicationProviders
            .AsNoTracking()
            .OrderByDescending(p => p.CreatedAt)
            .Select(p => new 
            {
                p.Id,
                p.Name,
                p.ProviderType,
                p.SenderAddress, // 🟢 Bổ sung trả về UI
                p.IsActive,
                // Chỉ trả về chuỗi ẩn "********" nếu Key đã được cấu hình
                ApiKey = string.IsNullOrEmpty(p.ApiKey) ? "" : "********",
                p.CreatedAt
            })
            .ToListAsync();
            
        return Ok(providers);
    }

    [HttpPost]
    public async Task<IActionResult> CreateProvider([FromBody] CommunicationProviderDto request)
    {
        var provider = new CommunicationProvider
        {
            Name = request.Name,
            ProviderType = request.ProviderType,
            SenderAddress = request.SenderAddress, // 🟢 Ánh xạ DTO sang Entity
            // 🛡️ MÃ HÓA KEY TRƯỚC KHI LƯU XUỐNG DB
            ApiKey = _encryptionService.Encrypt(request.ApiKey),
            IsActive = request.IsActive
        };

        _context.CommunicationProviders.Add(provider);
        await _context.SaveChangesAsync();

        // Trả về object ẩn danh để không chạm vào Entity đang được EF tracking
        return Ok(new
        {
            provider.Id,
            provider.Name,
            provider.ProviderType,
            provider.SenderAddress, // 🟢 Bổ sung trả về sau khi tạo
            provider.IsActive,
            ApiKey = "********",
            provider.CreatedAt
        });
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateProvider(Guid id, [FromBody] CommunicationProviderDto request)
    {
        var provider = await _context.CommunicationProviders.FirstOrDefaultAsync(p => p.Id == id);

        if (provider == null)
            return NotFound(new { message = "Không tìm thấy cấu hình hoặc bạn không có quyền." });

        provider.Name = request.Name;
        provider.ProviderType = request.ProviderType;
        provider.SenderAddress = request.SenderAddress; // 🟢 Cập nhật thuộc tính mới
        provider.IsActive = request.IsActive;

        // 🛡️ CHỈ CẬP NHẬT & MÃ HÓA LẠI NẾU NGƯỜI DÙNG NHẬP KEY MỚI (Khác chuỗi ẩn)
        if (!string.IsNullOrEmpty(request.ApiKey) && request.ApiKey != "********")
        {
            provider.ApiKey = _encryptionService.Encrypt(request.ApiKey);
        }

        _context.CommunicationProviders.Update(provider);
        await _context.SaveChangesAsync();

        // Trả về object ẩn danh thay vì trả Entity trực tiếp
        return Ok(new
        {
            provider.Id,
            provider.Name,
            provider.ProviderType,
            provider.SenderAddress, // 🟢 Bổ sung trả về sau khi update
            provider.IsActive,
            ApiKey = "********",
            provider.CreatedAt 
        });
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteProvider(Guid id)
    {
        var provider = await _context.CommunicationProviders.FirstOrDefaultAsync(p => p.Id == id);

        if (provider == null)
            return NotFound(new { message = "Không tìm thấy cấu hình hoặc bạn không có quyền." });

        _context.CommunicationProviders.Remove(provider);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Xóa cấu hình thành công." });
    }
}