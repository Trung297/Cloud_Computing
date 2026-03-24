using Amazon;
using Amazon.SecretsManager;
using Amazon.SecretsManager.Model;
using System.Text.Json;

namespace CloudSaaS.Api.Services.Security;

public static class AwsSecretsManagerHelper
{
    public static async Task<Dictionary<string, string>> GetSystemSecretsAsync()
    {
        // 1. Tên của "Két sắt" trên AWS mà chúng ta sẽ tạo
        string secretName = "CloudSaaS/SystemSecrets";
        string region = "ap-southeast-2"; // Khu vực Singapore (Gần VN nhất)

        // 2. Nếu đang code Local và chưa có tài khoản AWS, ta sẽ trả về chuỗi Cứng (Mock)
        // 🚨 KHI LÊN CLOUD THỰC TẾ, HÃY XÓA ĐOẠN IF NÀY VÀ ĐỂ NÓ GỌI XUỐNG DƯỚI!
        var isDevelopment = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") == "Development";
        

        // 3. Logic gọi lên AWS thật
        IAmazonSecretsManager client = new AmazonSecretsManagerClient(RegionEndpoint.GetBySystemName(region));
        var request = new GetSecretValueRequest
        {
            SecretId = secretName,
            VersionStage = "AWSCURRENT" 
        };

        try
        {
            var response = await client.GetSecretValueAsync(request);
            
            // AWS trả về một chuỗi JSON chứa các key. Ta parse nó ra Dictionary.
            return JsonSerializer.Deserialize<Dictionary<string, string>>(response.SecretString) 
                   ?? new Dictionary<string, string>();
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[LỖI CHÍ MẠNG] Không thể lấy được Secret từ AWS: {ex.Message}");
            throw; // Nếu không lấy được Key thì cho sập Server luôn, không cho chạy tiếp!
        }
    }
}