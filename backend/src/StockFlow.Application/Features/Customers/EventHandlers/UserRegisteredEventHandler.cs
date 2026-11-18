using MediatR;
using Microsoft.Extensions.Logging;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Auth.Events;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Domain.Entities;

namespace StockFlow.Application.Features.Customers.EventHandlers;

/// <summary>
/// Tự động khởi tạo hồ sơ Customer khi tài khoản khách hàng đăng ký thành công.
/// Đảm bảo người dùng mới có thể tạo đơn hàng, quản lý sổ địa chỉ mà không bị lỗi Customer.NotFound.
/// </summary>
public class UserRegisteredEventHandler : INotificationHandler<UserRegisteredEvent>
{
    private readonly ICustomerRepository _customerRepository;
    private readonly IUnitOfWork _unitOfWork;
    private readonly ILogger<UserRegisteredEventHandler> _logger;

    public UserRegisteredEventHandler(
        ICustomerRepository customerRepository,
        IUnitOfWork unitOfWork,
        ILogger<UserRegisteredEventHandler> logger)
    {
        _customerRepository = customerRepository;
        _unitOfWork = unitOfWork;
        _logger = logger;
    }

    public async Task Handle(UserRegisteredEvent notification, CancellationToken cancellationToken)
    {
        // Chỉ tạo hồ sơ Customer cho người dùng mang role Customer
        if (!string.Equals(notification.Role, "Customer", StringComparison.OrdinalIgnoreCase))
            return;

        var exists = await _customerRepository.ExistsByUserIdAsync(notification.UserId);
        if (exists)
            return;

        var date = DateTime.UtcNow.ToString("yyyyMMdd");
        var random = new Random().Next(1000, 9999);
        var customerCode = $"CUST-{date}-{random}";

        var customer = new Customer(
            notification.UserId,
            customerCode,
            notification.FullName,
            notification.Email,
            notification.PhoneNumber ?? string.Empty
        );

        await _customerRepository.AddAsync(customer, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        _logger.LogInformation("Đã tự động khởi tạo hồ sơ Customer {CustomerCode} cho User ID {UserId}", customerCode, notification.UserId);
    }
}
