using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using System;
using Xunit;

namespace StockFlow.UnitTests.Domain.Entities
{
    public class OrderTests
    {
        [Fact]
        public void CalculateTotal_ShouldCalculateCorrectly()
        {
            var order = new Order("ORD001", 1, "John", "123456789", "Address");
            order.AddItem(1, 2, 100m);
            order.AddItem(2, 1, 50m);

            order.CalculateTotal(20m, 10m);

            Assert.Equal(250m, order.SubTotal);
            Assert.Equal(260m, order.TotalAmount); // 250 + 20 - 10
        }

        [Fact]
        public void Confirm_WhenPending_ShouldChangeStatusToConfirmed()
        {
            var order = new Order("ORD001", 1, "John", "123456789", "Address");
            
            order.Confirm();

            Assert.Equal(OrderStatus.Confirmed, order.Status);
        }

        [Fact]
        public void Confirm_WhenNotPending_ShouldThrowException()
        {
            var order = new Order("ORD001", 1, "John", "123456789", "Address");
            order.Confirm(); // Confirmed now

            Assert.Throws<InvalidOperationException>(() => order.Confirm());
        }

        [Fact]
        public void Ship_WhenProcessing_ShouldChangeStatusToShipped()
        {
            var order = new Order("ORD001", 1, "John", "123456789", "Address");
            order.Confirm();
            order.StartProcessing();

            order.Ship();

            Assert.Equal(OrderStatus.Shipped, order.Status);
        }
    }
}
