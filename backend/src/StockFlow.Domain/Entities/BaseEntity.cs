namespace StockFlow.Domain.Entities;

public abstract class BaseEntity<TId>
{
    public TId Id { get; protected set; } = default!;

    public DateTime CreatedAt { get; protected set; }

    // internal set → cho phép Infrastructure (AppDbContext) ghi UpdatedAt
    // mà không để public (không để ngoài solution ghi được)
    public DateTime? UpdatedAt { get; internal set; }

    protected BaseEntity()
    {
        CreatedAt = DateTime.UtcNow;
    }
}