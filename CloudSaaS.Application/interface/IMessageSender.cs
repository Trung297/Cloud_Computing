namespace CloudSaaS.Application.Interfaces;

public interface IMessageSender
{
    // Hàm dùng chung cho cả Email, SMS, Zalo...
    Task<bool> SendAsync(string recipient, string subject, string content, string apiKey, string senderAddress);
}