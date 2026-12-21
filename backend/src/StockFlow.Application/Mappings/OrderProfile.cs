using AutoMapper;
using StockFlow.Application.Features.Orders.DTOs;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Mappings;

public class OrderProfile : Profile
{
    public OrderProfile()
    {
        CreateMap<Order, OrderDto>()
            .ForMember(dest => dest.CustomerName, opt => opt.MapFrom(src => src.Customer != null ? src.Customer.FullName : string.Empty))
            .ForMember(dest => dest.AllowedActions, opt => opt.MapFrom(src => GetAllowedActions(src.Status)))
            .ForMember(dest => dest.Items, opt => opt.MapFrom(src => src.OrderItems));

        CreateMap<OrderItem, OrderItemDto>()
            .ForMember(dest => dest.ProductName, opt => opt.MapFrom(src => src.Product.Name))
            .ForMember(dest => dest.ProductSku, opt => opt.MapFrom(src => src.Product.SKU));

        CreateMap<Payment, PaymentDto>();
    }

    private List<string> GetAllowedActions(OrderStatus status)
    {
        var allowedActions = new List<string>();
        switch (status)
        {
            case OrderStatus.Pending:
                allowedActions.Add("Confirm");
                allowedActions.Add("Cancel");
                break;
            case OrderStatus.Confirmed:
                allowedActions.Add("Processing");
                allowedActions.Add("Cancel");
                break;
            case OrderStatus.Processing:
                allowedActions.Add("Shipped");
                allowedActions.Add("Cancel");
                break;
            case OrderStatus.Shipped:
                allowedActions.Add("Complete");
                allowedActions.Add("Cancel");
                break;
        }
        return allowedActions;
    }
}
