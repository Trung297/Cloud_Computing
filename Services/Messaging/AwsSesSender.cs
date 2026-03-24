using Amazon;
using Amazon.SimpleEmail;
using Amazon.SimpleEmail.Model;
using CloudSaaS.Application.Interfaces;
using Microsoft.Extensions.Logging;

namespace CloudSaaS.Api.Services.Messaging;

public class AwsSesSender : IMessageSender
{
    private readonly ILogger<AwsSesSender> _logger;

    public AwsSesSender(ILogger<AwsSesSender> logger)
    {
        _logger = logger;
    }

    // 🟢 Đã thêm tham số senderAddress vào chữ ký hàm
    public async Task<bool> SendAsync(string recipient, string subject, string content, string apiKey, string senderAddress)
    {
        try
        {
            // 1. TÁCH CHUỖI API KEY (Định dạng chuẩn: AccessKey|SecretKey)
            var keys = apiKey.Split('|');
            if (keys.Length != 2)
            {
                _logger.LogError("[AWS SES] Định dạng API Key không hợp lệ. Yêu cầu chuẩn AccessKey|SecretKey.");
                return false;
            }

            string accessKey = keys[0].Trim();
            string secretKey = keys[1].Trim();

            // 2. KHỞI TẠO CLIENT KẾT NỐI AWS (Chọn Region Singapore cho gần VN)
            using var client = new AmazonSimpleEmailServiceClient(accessKey, secretKey, RegionEndpoint.APSoutheast1);

            // 3. ĐÓNG GÓI BỨC THƯ (SendEmailRequest)
            var sendRequest = new SendEmailRequest
            {
                Source = senderAddress, // 🟢 Dùng email lấy từ Database thay vì hardcode
                Destination = new Destination
                {
                    ToAddresses = new List<string> { recipient }
                },
                Message = new Message
                {
                    Subject = new Content(subject),
                    Body = new Body
                    {
                        // Gửi dưới dạng HTML để Template React render đẹp mắt
                        Html = new Content
                        {
                            Charset = "UTF-8",
                            Data = content
                        },
                        // Fallback dạng Text thuần cho các trình duyệt mail cũ
                        Text = new Content
                        {
                            Charset = "UTF-8",
                            Data = content
                        }
                    }
                }
            };

            _logger.LogInformation($"[AWS SES] Đang kết nối lên Amazon để gửi thư tới {recipient} từ {senderAddress}...");

            // 4. BÓP CÒ! GỌI LÊN MÁY CHỦ AMAZON
            var response = await client.SendEmailAsync(sendRequest);

            if (response.HttpStatusCode == System.Net.HttpStatusCode.OK)
            {
                _logger.LogInformation($"[AWS SES] ✅ Bắn email THÀNH CÔNG! MessageId: {response.MessageId}");
                return true;
            }

            _logger.LogWarning($"[AWS SES] ⚠️ Gửi thất bại. Mã lỗi HTTP: {response.HttpStatusCode}");
            return false;
        }
        catch (AmazonSimpleEmailServiceException ex)
        {
            _logger.LogError($"[AWS SES LỖI] Từ chối từ Amazon: {ex.Message}");
            return false;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, $"[AWS SES LỖI] Ngoại lệ hệ thống: {ex.Message}");
            return false;
        }
    }
}