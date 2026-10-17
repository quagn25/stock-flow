using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StockFlow.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class InventoryUpdate_Phase1 : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Foreign keys were already dropped in MySQL prior to migration failure
            // migrationBuilder.DropForeignKey(
            //     name: "fk_inventory_transactions_orders_order_id",
            //     table: "Inventory_Transactions");
            // 
            // migrationBuilder.DropForeignKey(
            //     name: "fk_inventory_transactions_purchase_orders_purchase_order_id",
            //     table: "Inventory_Transactions");

            migrationBuilder.AddColumn<DateTime>(
                name: "version",
                table: "Inventories",
                type: "timestamp(6)",
                rowVersion: true,
                nullable: false,
                defaultValueSql: "CURRENT_TIMESTAMP(6)");

            migrationBuilder.AddForeignKey(
                name: "fk_inventory_transactions_orders_order_id",
                table: "Inventory_Transactions",
                column: "order_id",
                principalTable: "Orders",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "fk_inventory_transactions_purchase_orders_purchase_order_id",
                table: "Inventory_Transactions",
                column: "purchase_order_id",
                principalTable: "Purchase_Orders",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_inventory_transactions_orders_order_id",
                table: "Inventory_Transactions");

            migrationBuilder.DropForeignKey(
                name: "fk_inventory_transactions_purchase_orders_purchase_order_id",
                table: "Inventory_Transactions");

            migrationBuilder.DropColumn(
                name: "version",
                table: "Inventories");

            migrationBuilder.AddForeignKey(
                name: "fk_inventory_transactions_orders_order_id",
                table: "Inventory_Transactions",
                column: "order_id",
                principalTable: "Orders",
                principalColumn: "id");

            migrationBuilder.AddForeignKey(
                name: "fk_inventory_transactions_purchase_orders_purchase_order_id",
                table: "Inventory_Transactions",
                column: "purchase_order_id",
                principalTable: "Purchase_Orders",
                principalColumn: "id");
        }
    }
}
