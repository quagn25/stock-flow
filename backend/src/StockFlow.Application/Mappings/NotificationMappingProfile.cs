using AutoMapper;

using StockFlow.Application.Features.Notifications.DTOs;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Mappings;

public class NotificationMappingProfile : Profile
{
    public NotificationMappingProfile()
    {
        CreateMap<Notification, NotificationDto>()
            .ForMember(d => d.TypeLabel, opt => opt.MapFrom(src => GetLabel(src.Type)));
    }

    private static string GetLabel(NotificationType type) => type switch
    {
        NotificationType.OrderConfirmed => "Đơn hàng xác nhận",
        NotificationType.OrderShipped => "Đơn hàng đang giao",
        NotificationType.OrderCompleted => "Đơn hàng hoàn tất",
        NotificationType.OrderCancelled => "Đơn hàng đã hủy",
        NotificationType.PaymentPaid => "Thanh toán thành công",
        NotificationType.PaymentFailed => "Thanh toán thất bại",
        NotificationType.LowStockAlert => "Cảnh báo tồn kho",
        NotificationType.PurchaseOrderReceived => "Nhập hàng hoàn tất",
        _ => "Thông báo"
    };
}