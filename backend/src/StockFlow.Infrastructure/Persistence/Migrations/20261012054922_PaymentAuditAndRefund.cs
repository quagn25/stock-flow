using System;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StockFlow.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class PaymentAuditAndRefund : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "failure_reason",
                table: "Payments",
                type: "varchar(500)",
                maxLength: 500,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "refund_reference",
                table: "Payments",
                type: "varchar(100)",
                maxLength: 100,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<DateTime>(
                name: "refunded_at",
                table: "Payments",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "PaymentEvents",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("MySql:ValueGenerationStrategy", MySqlValueGenerationStrategy.IdentityColumn),
                    payment_id = table.Column<long>(type: "bigint", nullable: false),
                    event_type = table.Column<string>(type: "varchar(30)", maxLength: 30, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    previous_status = table.Column<string>(type: "varchar(30)", maxLength: 30, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    new_status = table.Column<string>(type: "varchar(30)", maxLength: 30, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    amount = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    reference_code = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    provider = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    performed_by_user_id = table.Column<Guid>(type: "char(36)", nullable: true, collation: "ascii_general_ci"),
                    occurred_at = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    payload_hash = table.Column<string>(type: "varchar(128)", maxLength: 128, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    failure_reason = table.Column<string>(type: "varchar(500)", maxLength: 500, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    created_at = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    updated_at = table.Column<DateTime>(type: "datetime(6)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_payment_events", x => x.id);
                    table.ForeignKey(
                        name: "fk_payment_events_payments_payment_id",
                        column: x => x.payment_id,
                        principalTable: "Payments",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "ix_payments_created_at",
                table: "Payments",
                column: "created_at");

            migrationBuilder.CreateIndex(
                name: "ix_payments_method",
                table: "Payments",
                column: "method");

            migrationBuilder.CreateIndex(
                name: "ix_payments_paid_at",
                table: "Payments",
                column: "paid_at");

            migrationBuilder.CreateIndex(
                name: "ix_payments_status",
                table: "Payments",
                column: "status");

            migrationBuilder.CreateIndex(
                name: "ix_payment_events_occurred_at",
                table: "PaymentEvents",
                column: "occurred_at");

            migrationBuilder.CreateIndex(
                name: "ix_payment_events_payment_id",
                table: "PaymentEvents",
                column: "payment_id");

            migrationBuilder.CreateIndex(
                name: "ix_payment_events_reference_code",
                table: "PaymentEvents",
                column: "reference_code");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "PaymentEvents");

            migrationBuilder.DropIndex(
                name: "ix_payments_created_at",
                table: "Payments");

            migrationBuilder.DropIndex(
                name: "ix_payments_method",
                table: "Payments");

            migrationBuilder.DropIndex(
                name: "ix_payments_paid_at",
                table: "Payments");

            migrationBuilder.DropIndex(
                name: "ix_payments_status",
                table: "Payments");

            migrationBuilder.DropColumn(
                name: "failure_reason",
                table: "Payments");

            migrationBuilder.DropColumn(
                name: "refund_reference",
                table: "Payments");

            migrationBuilder.DropColumn(
                name: "refunded_at",
                table: "Payments");
        }
    }
}
