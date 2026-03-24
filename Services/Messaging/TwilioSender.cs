using Microsoft.Extensions.Logging;
using Twilio;
using Twilio.Rest.Api.V2010.Account;
using Twilio.Types;
using CloudSaaS.Application.Interfaces;

namespace CloudSaaS.Api.Services.Messaging;

public class TwilioSender : IMessageSender
{
    private readonly ILogger<TwilioSender> _logger;

    public TwilioSender(ILogger<TwilioSender> logger)
    {
        _logger = logger;
    }

    // 🟢 Đã thêm tham số senderAddress vào chữ ký hàm
    public async Task<bool> SendAsync(string recipient, string subject, string content, string apiKey, string senderAddress)
    {
        try
        {
            // 1. TÁCH CHUỖI API KEY (Định dạng chuẩn: AccountSID|AuthToken)
            var keys = apiKey.Split('|');
            if (keys.Length != 2)
            {
                _logger.LogError("[TWILIO SMS] Định dạng API Key không hợp lệ. Yêu cầu chuẩn AccountSID|AuthToken.");
                return false;
            }

            string accountSid = keys[0].Trim();
            string authToken = keys[1].Trim();

            // 2. KHỞI TẠO CLIENT KẾT NỐI MÁY CHỦ TWILIO
            TwilioClient.Init(accountSid, authToken);

            _logger.LogInformation($"[TWILIO SMS] Đang kết nối Twilio để gửi tin nhắn tới {recipient} từ số {senderAddress}...");

            // 3. ĐÓNG GÓI VÀ BÓP CÒ BẮN SMS
            var message = await MessageResource.CreateAsync(
                body: content,
                from: new PhoneNumber(senderAddress), // 🟢 Dùng trực tiếp biến truyền từ DB xuống
                to: new PhoneNumber(recipient)
            );

            // Twilio trả về Sid (Message ID) nếu đưa vào hàng đợi viễn thông thành công
            if (!string.IsNullOrEmpty(message.Sid))
            {
                _logger.LogInformation($"[TWILIO SMS] ✅ Bắn SMS THÀNH CÔNG! MessageId: {message.Sid}");
                return true;
            }

            _logger.LogWarning("[TWILIO SMS] ⚠️ Gửi thất bại nhưng không có exception ném ra.");
            return false;
        }
        catch (Twilio.Exceptions.ApiException ex)
        {
            // Lỗi này thường do sai Key, số điện thoại chưa Verify Sandbox, hoặc hết tiền
            _logger.LogError($"[TWILIO LỖI] Từ chối từ Twilio (Mã lỗi {ex.Code}): {ex.Message}");
            return false;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, $"[TWILIO LỖI] Ngoại lệ hệ thống: {ex.Message}");
            return false;
        }
    }
}