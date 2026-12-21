using System;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StockFlow.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddPhase2InventoryEnhancements : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "idempotency_key",
                table: "Orders",
                type: "varchar(64)",
                maxLength: 64,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<decimal>(
                name: "unit_cost",
                table: "Order_Items",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<long>(
                name: "inventory_batch_id",
                table: "Inventory_Transactions",
                type: "bigint",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "maximum_stock",
                table: "Inventories",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "reserved_quantity",
                table: "Inventories",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateTable(
                name: "Inventory_Batches",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("MySql:ValueGenerationStrategy", MySqlValueGenerationStrategy.IdentityColumn),
                    product_id = table.Column<int>(type: "int", nullable: false),
                    batch_number = table.Column<string>(type: "varchar(64)", maxLength: 64, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    manufacturing_date = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    expiry_date = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    quantity = table.Column<int>(type: "int", nullable: false),
                    reserved_quantity = table.Column<int>(type: "int", nullable: false),
                    unit_cost = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    status = table.Column<string>(type: "varchar(20)", maxLength: 20, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    version = table.Column<DateTime>(type: "timestamp(6)", rowVersion: true, nullable: false),
                    created_at = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    updated_at = table.Column<DateTime>(type: "datetime(6)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_inventory_batches", x => x.id);
                    table.ForeignKey(
                        name: "fk_inventory_batches_products_product_id",
                        column: x => x.product_id,
                        principalTable: "Products",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "ix_orders_idempotency_key",
                table: "Orders",
                column: "idempotency_key",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_inventory_transactions_inventory_batch_id",
                table: "Inventory_Transactions",
                column: "inventory_batch_id");

            migrationBuilder.CreateIndex(
                name: "ix_inventory_batches_product_id_batch_number",
                table: "Inventory_Batches",
                columns: new[] { "product_id", "batch_number" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_inventory_batches_product_id_status_expiry_date",
                table: "Inventory_Batches",
                columns: new[] { "product_id", "status", "expiry_date" });

            migrationBuilder.AddForeignKey(
                name: "fk_inventory_transactions_inventory_batches_inventory_batch_id",
                table: "Inventory_Transactions",
                column: "inventory_batch_id",
                principalTable: "Inventory_Batches",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_inventory_transactions_inventory_batches_inventory_batch_id",
                table: "Inventory_Transactions");

            migrationBuilder.DropTable(
                name: "Inventory_Batches");

            migrationBuilder.DropIndex(
                name: "ix_orders_idempotency_key",
                table: "Orders");

            migrationBuilder.DropIndex(
                name: "ix_inventory_transactions_inventory_batch_id",
                table: "Inventory_Transactions");

            migrationBuilder.DropColumn(
                name: "idempotency_key",
                table: "Orders");

            migrationBuilder.DropColumn(
                name: "unit_cost",
                table: "Order_Items");

            migrationBuilder.DropColumn(
                name: "inventory_batch_id",
                table: "Inventory_Transactions");

            migrationBuilder.DropColumn(
                name: "maximum_stock",
                table: "Inventories");

            migrationBuilder.DropColumn(
                name: "reserved_quantity",
                table: "Inventories");
        }
    }
}
