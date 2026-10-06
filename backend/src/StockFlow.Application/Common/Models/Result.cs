using StockFlow.Application.DTOs.Auth;

namespace StockFlow.Application.Common.Models;

public class Result
{
    protected Result(bool isSuccess, Error error)
    {
        if (isSuccess && error != Error.None)
            throw new InvalidOperationException("Success result cannot have error.");
        if (!isSuccess && error == Error.None)
            throw new InvalidOperationException("Failure result must have error.");

        IsSuccess = isSuccess;
        Error = error;
    }

    public bool IsSuccess { get; }
    public bool IsFailure => !IsSuccess;
    public Error Error { get; }

    public static Result Success() => new(true, Error.None);
    public static Result Failure(Error error) => new(false, error);
    public static Result<TValue> Success<TValue>(TValue value) => new(value, true, Error.None);
    public static Result<TValue> Failure<TValue>(Error error) => new(default!, false, error);

    public static implicit operator Result(Error error) => Result.Failure(error);
}

public class Result<TValue> : Result
{
    private readonly TValue _value;

    internal Result(TValue value, bool isSuccess, Error error) : base(isSuccess, error)
    {
        _value = value;
    }

    // Throw nếu truy cập Value khi IsFailure
    public TValue Value => IsSuccess
        ? _value
        : throw new InvalidOperationException("Cannot access Value of a failure Result.");

    public static Result<AuthResponse> Failure(string v)
    {
        throw new NotImplementedException();
    }

    public static Result<AuthResponse> Failure(string v1, string v2)
    {
        throw new NotImplementedException();
    }

    // Implicit conversion → dùng được: return product; thay vì return Result.Success(product);
    public static implicit operator Result<TValue>(TValue value) => Result.Success(value);
    public static implicit operator Result<TValue>(Error error) => Result.Failure<TValue>(error);
}
