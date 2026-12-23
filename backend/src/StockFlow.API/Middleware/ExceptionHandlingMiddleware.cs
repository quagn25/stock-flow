using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StockFlow.Domain.Exceptions;

namespace StockFlow.API.Middleware;

public sealed class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;

    public ExceptionHandlingMiddleware(
        RequestDelegate next,
        ILogger<ExceptionHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception exception)
        {
            _logger.LogError(exception, "Exception: {Message}", exception.Message);
            await HandleExceptionAsync(context, exception);
        }
    }

    private static async Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        var (statusCode, title) = exception switch
        {
            NotFoundException           => (StatusCodes.Status404NotFound,            "Not Found"),
            BusinessRuleException       => (StatusCodes.Status422UnprocessableEntity, "Business Rule Violation"),
            ConflictException           => (StatusCodes.Status409Conflict,            "Conflict"),
            DbUpdateConcurrencyException => (StatusCodes.Status409Conflict,           "Concurrency Conflict"),
            UnauthorizedAccessException => (StatusCodes.Status401Unauthorized,      "Unauthorized"),
            _                           => (StatusCodes.Status500InternalServerError, "Server Error")
        };

        var detail = exception switch
        {
            NotFoundException or BusinessRuleException or ConflictException => exception.Message,
            DbUpdateConcurrencyException => "Dữ liệu đã được cập nhật bởi thao tác khác. Vui lòng tải lại và thử lại.",
            UnauthorizedAccessException => "Bạn không có quyền thực hiện thao tác này.",
            _ => "Đã xảy ra lỗi hệ thống nội bộ. Vui lòng thử lại sau."
        };

        var problemDetails = new ProblemDetails
        {
            Status = statusCode,
            Title = title,
            Detail = detail,
            Instance = context.Request.Path
        };

        problemDetails.Extensions["traceId"] = context.TraceIdentifier;

        context.Response.StatusCode = statusCode;
        context.Response.ContentType = "application/problem+json";

        await context.Response.WriteAsJsonAsync(problemDetails);
    }
}
