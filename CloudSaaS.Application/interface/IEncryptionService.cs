namespace CloudSaaS.Application.Interfaces;

public interface IEncryptionService
{
    // Biến chữ rõ (Plain-text) thành chuỗi loằng ngoằng (Cipher-text Base64)
    string Encrypt(string plainText);
    
    // Dịch ngược chuỗi Base64 về lại API Key gốc
    string Decrypt(string cipherText);
}