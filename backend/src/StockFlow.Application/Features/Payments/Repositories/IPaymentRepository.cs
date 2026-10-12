using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Payments.DTOs;
using StockFlow.Domain.Entities;

namespace StockFlow.Application.Features.Payments.Repositories;

public interface IPaymentRepository : IRepository<Payment, long>
{
    Task<Payment?> GetByIdWithDetailsAsync(long id);
    Task<Payment?> GetByOrderIdAsync(long orderId);
    Task<Payment?> GetByOrderCodeAsync(string orderCode);
    Task<Payment?> GetByTransactionCodeAsync(string transactionCode);
    Task<PagedList<Payment>> GetPagedPaymentsAsync(PaymentListQuery query);
    Task<List<PaymentEvent>> GetEventsByPaymentIdAsync(long paymentId);
    Task AddEventAsync(PaymentEvent paymentEvent);
    Task<PaymentSummaryDto> GetSummaryAsync();
}
