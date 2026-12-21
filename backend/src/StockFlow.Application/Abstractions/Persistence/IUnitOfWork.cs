// Pattern: Gom tất cả thay đổi trong một request vào một "đơn vị công việc" duy nhất → commit hoặc rollback cùng lúc.
// Tại sao dùng: Tránh trường hợp Order được lưu nhưng Inventory chưa kịp trừ do 2 SaveChanges riêng lẻ.
namespace StockFlow.Application.Abstractions.Persistence;

public interface IUnitOfWork
{
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
    Task<T> ExecuteInTransactionAsync<T>(Func<CancellationToken, Task<T>> action, CancellationToken cancellationToken = default);
}
