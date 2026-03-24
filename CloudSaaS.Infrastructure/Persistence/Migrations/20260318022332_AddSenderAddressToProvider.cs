using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CloudSaaS.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddSenderAddressToProvider : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "SenderAddress",
                table: "CommunicationProviders",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "SenderAddress",
                table: "CommunicationProviders");
        }
    }
}
