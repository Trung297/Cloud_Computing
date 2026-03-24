using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CloudSaaS.Infrastructure.Persistence;
using CloudSaaS.Domain.Entities;
using Microsoft.AspNetCore.Authorization;

namespace CloudSaaS.Api.Controllers;

[Authorize] // BẮT BUỘC PHẢI CÓ TOKEN MỚI ĐƯỢC VÀO
[ApiController]
[Route("api/[controller]")]
public class CustomersController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public CustomersController(ApplicationDbContext context)
    {
        _context = context;
    }

    // 1. API Lấy danh sách khách hàng
    [HttpGet]
    public async Task<IActionResult> GetCustomers([FromQuery] CustomerQueryParameters query)
    {
        // Khởi tạo truy vấn (Lúc này chưa gọi xuống DB)
        var dbQuery = _context.Customers.AsQueryable();

        // 🔍 BƯỚC 1: TÌM KIẾM (SEARCH)
        if (!string.IsNullOrWhiteSpace(query.SearchTerm))
        {
            var searchTerm = query.SearchTerm.Trim().ToLower();
            dbQuery = dbQuery.Where(c => 
                c.FullName.ToLower().Contains(searchTerm) || 
                c.Email.ToLower().Contains(searchTerm) || 
                c.PhoneNumber.Contains(searchTerm));
        }

        // 📊 BƯỚC 2: ĐẾM TỔNG SỐ LƯỢNG (Dành cho Frontend làm nút chuyển trang)
        var totalCount = await dbQuery.CountAsync();

        // 📄 BƯỚC 3: PHÂN TRANG (PAGINATION)
        var customers = await dbQuery
            .OrderByDescending(c => c.CreatedAt)
            .Skip((query.PageNumber - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync();

        // Đóng gói kết quả trả về
        var result = new PagedResult<Customer>
        {
            Items = customers,
            TotalCount = totalCount,
            PageNumber = query.PageNumber,
            PageSize = query.PageSize
        };

        return Ok(result);
    }

    // 2. API Tạo mới khách hàng
    [HttpPost]
    public async Task<IActionResult> CreateCustomer([FromBody] CreateCustomerDto request)
    {
        var newCustomer = new Customer
        {
            FullName = request.FullName,
            Email = request.Email,
            PhoneNumber = request.PhoneNumber
        };

        // 🔮 MA THUẬT TIẾP THEO:
        // Em cũng KHÔNG CẦN gán newCustomer.TenantId = ...
        // Hàm SaveChangesAsync mà chúng ta override hôm trước sẽ tự động nhét TenantId vào!
        _context.Customers.Add(newCustomer);
        await _context.SaveChangesAsync();

        return Ok(newCustomer);
    }

    // 3. API Sửa thông tin khách hàng
    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateCustomer(Guid id, [FromBody] UpdateCustomerDto request)
    {
        // 🔮 LƯU Ý SENIOR: Dùng FirstOrDefaultAsync thay vì FindAsync để ép EF Core 
        // luôn luôn chạy qua tấm khiên Global Query Filter. 
        // Nó sẽ tự động kiểm tra xem Khách hàng này có thuộc về Tenant đang đăng nhập không.
        var customer = await _context.Customers.FirstOrDefaultAsync(c => c.Id == id);

        if (customer == null)
        {
            return NotFound(new { message = "Không tìm thấy khách hàng hoặc bạn không có quyền truy cập." });
        }

        // Cập nhật dữ liệu
        customer.FullName = request.FullName;
        customer.Email = request.Email;
        customer.PhoneNumber = request.PhoneNumber;

        // Lưu ý: customer.UpdatedAt sẽ được tự động gán lúc SaveChangesAsync
        _context.Customers.Update(customer);
        await _context.SaveChangesAsync();

        return Ok(customer);
    }

    // 4. API Xóa khách hàng
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteCustomer(Guid id)
    {
        var customer = await _context.Customers.FirstOrDefaultAsync(c => c.Id == id);

        if (customer == null)
        {
            return NotFound(new { message = "Không tìm thấy khách hàng hoặc bạn không có quyền truy cập." });
        }

        _context.Customers.Remove(customer);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Xóa khách hàng thành công." });
    }
    
    // 5. API Gán Nhãn (Tags) cho Khách hàng (Xử lý Quan hệ N-N)
    [HttpPost("{id:guid}/tags")]
    public async Task<IActionResult> AssignTagsToCustomer(Guid id, [FromBody] AssignTagsDto request)
    {
        // 1. Tìm Khách hàng và móc luôn (Include) bảng trung gian CustomerTags lên bộ nhớ
        var customer = await _context.Customers
            .Include(c => c.CustomerTags) 
            .FirstOrDefaultAsync(c => c.Id == id);

        if (customer == null)
        {
            return NotFound(new { message = "Không tìm thấy Khách hàng hoặc bạn không có quyền truy cập." });
        }

        // 2. Bảo mật: Lọc lại các TagId Frontend gửi lên
        // Đề phòng Hacker cố tình gửi TagId của công ty khác. 
        // Nhờ Global Query Filter, lệnh này chỉ lấy ra những Tag thuộc về công ty đang đăng nhập.
        var validTagIds = await _context.Tags
            .Where(t => request.TagIds.Contains(t.Id))
            .Select(t => t.Id)
            .ToListAsync();

        // 3. Thuật toán Đồng bộ (Sync - Replace All):
        // Xóa sạch các Tag cũ của khách hàng này...
        _context.CustomerTags.RemoveRange(customer.CustomerTags);
        
        // ...và tạo danh sách Tag mới từ mảng hợp lệ
        var newCustomerTags = validTagIds.Select(tagId => new CustomerTag
        {
            CustomerId = customer.Id,
            TagId = tagId
            // Lưu ý: TenantId sẽ được EF Core tự động chèn vào nhờ hàm SaveChangesAsync
        }).ToList();

        // 4. Lưu vào Database
        await _context.CustomerTags.AddRangeAsync(newCustomerTags);
        await _context.SaveChangesAsync();

        return Ok(new 
        { 
            message = "Cập nhật Nhãn dán thành công!",
            assignedTagCount = validTagIds.Count 
        });
    }
}


// DTO (Data Transfer Object) để nhận dữ liệu từ Frontend
public class CreateCustomerDto
{
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
}

public class UpdateCustomerDto
{
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
}

// --- CÁC CLASS DÙNG CHO PHÂN TRANG & TÌM KIẾM ---

// Nhận tham số từ URL (Ví dụ: ?searchTerm=nguyen&pageNumber=1&pageSize=10)
public class CustomerQueryParameters
{
    public string? SearchTerm { get; set; }
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 10; // Mặc định mỗi trang 10 người
}

// Khung chuẩn để trả về dữ liệu phân trang cho Frontend
public class PagedResult<T>
{
    public List<T> Items { get; set; } = new();
    public int TotalCount { get; set; }
    public int PageNumber { get; set; }
    public int PageSize { get; set; }
    
    // Tự động tính ra tổng số trang
    public int TotalPages => (int)Math.Ceiling(TotalCount / (double)PageSize);
}
// DTO dùng để nhận mảng TagIds từ Frontend
public class AssignTagsDto
{
    public List<Guid> TagIds { get; set; } = new List<Guid>();
}