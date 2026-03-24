namespace CloudSaaS.Application.DTOs;

public class CommunicationProviderDto
{
    public string Name { get; set; } = string.Empty;
    public string ProviderType { get; set; } = string.Empty;
    public string ApiKey { get; set; } = string.Empty;
    public string SenderAddress { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
}