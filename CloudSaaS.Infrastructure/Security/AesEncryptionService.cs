using System.Security.Cryptography;
using System.Text;
using CloudSaaS.Application.Interfaces;

namespace CloudSaaS.Infrastructure.Security;

public class AesEncryptionService : IEncryptionService
{
    private readonly string _key;

    public AesEncryptionService(string key)
    {
        // Guard Clause: Chặn ngay từ cửa nếu Dev cấu hình sai độ dài Key
        if (string.IsNullOrEmpty(key) || Encoding.UTF8.GetByteCount(key) != 32)
            throw new ArgumentException("Lỗi nghiêm trọng: Encryption key phải có độ dài chính xác 32 bytes (AES-256).");
            
        _key = key;
    }

    public string Encrypt(string plainText)
    {
        if (string.IsNullOrEmpty(plainText)) return plainText;

        using var aes = Aes.Create();
        aes.Key = Encoding.UTF8.GetBytes(_key);
        
        // Tạo IV (Initialization Vector) ngẫu nhiên mỗi lần mã hóa để chống Hacker suy đoán
        aes.GenerateIV(); 

        using var encryptor = aes.CreateEncryptor(aes.Key, aes.IV);
        using var ms = new MemoryStream();
        
        // KỸ THUẬT SENIOR: Gắn kèm cái IV (16 bytes) lên ngay đầu chuỗi kết quả
        // Để lúc giải mã, hàm Decrypt biết đường mà bóc ra xài.
        ms.Write(aes.IV, 0, aes.IV.Length); 
        
        using (var cs = new CryptoStream(ms, encryptor, CryptoStreamMode.Write))
        using (var sw = new StreamWriter(cs))
        {
            sw.Write(plainText);
        }

        // Trả về chuỗi an toàn dạng Base64 để lưu vào Database
        return Convert.ToBase64String(ms.ToArray());
    }

    public string Decrypt(string cipherText)
    {
        if (string.IsNullOrEmpty(cipherText)) return cipherText;

        var fullCipher = Convert.FromBase64String(cipherText);
        
        using var aes = Aes.Create();
        aes.Key = Encoding.UTF8.GetBytes(_key);

        // Bóc 16 bytes đầu tiên ra làm IV
        var iv = new byte[16];
        Array.Copy(fullCipher, 0, iv, 0, iv.Length);
        aes.IV = iv;

        using var decryptor = aes.CreateDecryptor(aes.Key, aes.IV);
        
        // Phần còn lại chính là dữ liệu đã bị mã hóa
        using var ms = new MemoryStream(fullCipher, iv.Length, fullCipher.Length - iv.Length);
        using var cs = new CryptoStream(ms, decryptor, CryptoStreamMode.Read);
        using var sr = new StreamReader(cs);

        return sr.ReadToEnd();
    }
}