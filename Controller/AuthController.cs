using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using CloudSaaS.Infrastructure.Persistence;
using BCrypt.Net;

namespace CloudSaaS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly IConfiguration _configuration;

    public AuthController(ApplicationDbContext context, IConfiguration configuration)
    {
        _context = context;
        _configuration = configuration;
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        // 1. Tìm User theo Email (Lưu ý: Lúc này chưa có Token nên Query Filter có thể chặn, 
        // nhưng vì AuthController là nơi cấp Token, ta tạm thời cho phép query qua IgnoreQueryFilters)
        var user = await _context.Users
            .IgnoreQueryFilters() 
            .FirstOrDefaultAsync(u => u.Email == request.Email);

        // 2. Kiểm tra User tồn tại và Mật khẩu có khớp với mã băm BCrypt không
        if (user == null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
        {
            return Unauthorized(new { message = "Email hoặc mật khẩu không chính xác." });
        }

        // 3. Khởi tạo các Claims (Thông tin gói gọn trong Token)
        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.Email, user.Email),
            new Claim("tenantId", user.TenantId.ToString()), // ĐÂY LÀ LINH HỒN CỦA MULTI-TENANT
            new Claim(ClaimTypes.Role, user.Role)
        };

        // 4. Ký và đóng gói Token
        var secretKey = _configuration["JwtSettings:Secret"];
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey!));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var tokenDescriptor = new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(claims),
            Expires = DateTime.UtcNow.AddHours(2), // Token sống được 2 tiếng
            SigningCredentials = creds
        };

        var tokenHandler = new JwtSecurityTokenHandler();
        var token = tokenHandler.CreateToken(tokenDescriptor);

        // 5. Trả về Token cho Frontend
        return Ok(new
        {
            token = tokenHandler.WriteToken(token),
            role = user.Role,
            tenantId = user.TenantId
        });
    }
}

// DTO (Data Transfer Object) để nhận data từ Frontend gửi lên
public class LoginRequest
{
    public string Email { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
}