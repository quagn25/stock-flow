using AutoMapper;
using StockFlow.Application.Features.Payments.DTOs;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Mappings;

public class PaymentProfile : Profile
{
    public PaymentProfile()
    {
        CreateMap<Payment, PaymentDto>()
            .ForMember(dest => dest.OrderCode, opt => opt.MapFrom(src => src.Order != null ? src.Order.OrderCode : string.Empty))
            .ForMember(dest => dest.CustomerId, opt => opt.MapFrom(src => src.Order != null ? src.Order.CustomerId : 0))
            .ForMember(dest => dest.CustomerName, opt => opt.MapFrom(src => src.Order != null && src.Order.Customer != null ? src.Order.Customer.FullName : string.Empty))
            .ForMember(dest => dest.AllowedActions, opt => opt.MapFrom(src => CalculateAllowedActions(src.Method, src.Status)));

        CreateMap<PaymentEvent, PaymentEventDto>();
    }

    public static List<string> CalculateAllowedActions(PaymentMethod method, PaymentStatus status)
    {
        var actions = new List<string>();

        if (status == PaymentStatus.Pending)
        {
            switch (method)
            {
                case PaymentMethod.COD:
                case PaymentMethod.Cash:
                    actions.Add("confirm-cod");
                    actions.Add("mark-failed");
                    break;
                case PaymentMethod.BankTransfer:
                    actions.Add("verify-bank-transfer");
                    actions.Add("mark-failed");
                    break;
                case PaymentMethod.VNPay:
                case PaymentMethod.MoMo:
                    actions.Add("mark-failed");
                    break;
            }
        }
        else if (status == PaymentStatus.Paid)
        {
            actions.Add("refund");
        }

        return actions;
    }
}
