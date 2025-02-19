using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BLMapServer.Migrations
{
    /// <inheritdoc />
    public partial class AddDeleteReason : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IPAddressBytes",
                table: "MapEntities");

            migrationBuilder.AddColumn<string>(
                name: "DeleteReason",
                table: "MapEntities",
                type: "TEXT",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "IPAddress",
                table: "MapEntities",
                type: "TEXT",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DeleteReason",
                table: "MapEntities");

            migrationBuilder.DropColumn(
                name: "IPAddress",
                table: "MapEntities");

            migrationBuilder.AddColumn<byte[]>(
                name: "IPAddressBytes",
                table: "MapEntities",
                type: "BLOB",
                maxLength: 16,
                nullable: false,
                defaultValue: new byte[0]);
        }
    }
}
