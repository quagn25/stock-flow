using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Products.DTOs;
using StockFlow.Application.Features.Products.Repositories;
using StockFlow.Domain.Entities;

namespace StockFlow.Application.Features.Products.Services;

public class ProductService(
    IProductRepository productRepository,
    IRepository<Category, int> categoryRepository,
    IUnitOfWork unitOfWork) : IProductService
{
    public async Task<Result<IEnumerable<ProductDto>>> GetProductsAsync(ProductListQuery query, CancellationToken cancellationToken = default)
    {
        var products = await productRepository.GetProductsWithCategoryAsync(query, cancellationToken);
        var dtos = products.Select(MapToDto).ToList();
        return dtos;
    }

    public async Task<Result<ProductDto>> GetProductByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        var product = await productRepository.GetProductWithCategoryByIdAsync(id, cancellationToken);

        if (product == null)
            return Error.NotFound("Product.NotFound", "Không tìm thấy sản phẩm.");

        return MapToDto(product);
    }

    public async Task<Result<ProductDto>> CreateProductAsync(CreateProductRequest request, CancellationToken cancellationToken = default)
    {
        var skuUpper = request.SKU.Trim().ToUpperInvariant();

        // Check SKU uniqueness
        var skuExists = await productRepository
            .AnyAsync(p => p.SKU == skuUpper, cancellationToken);
        if (skuExists)
            return Error.Conflict("Product.SkuExists", "Mã SKU này đã tồn tại.");

        // Check Category existence
        var category = await categoryRepository.GetByIdAsync(request.CategoryId, cancellationToken);
        if (category == null)
            return Error.NotFound("Category.NotFound", "Không tìm thấy danh mục được chỉ định.");
            
        if (!category.IsActive)
            return Error.Validation("Category.Inactive", "Danh mục đã bị vô hiệu hóa.");

        var product = new Product(
            sku: request.SKU,
            name: request.Name,
            sellingPrice: request.SellingPrice,
            costPrice: request.CostPrice,
            categoryId: request.CategoryId,
            description: request.Description,
            imageUrl: request.ImageUrl,
            unit: request.Unit,
            barcode: request.Barcode
        );

        await productRepository.AddAsync(product, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        // Build DTO directly — navigation property may be null right after AddAsync
        return new ProductDto(
            product.Id, product.SKU, product.Name, product.Description,
            product.SellingPrice, product.CostPrice, product.IsActive,
            product.CategoryId, category.Name,
            product.CreatedAt, product.UpdatedAt,
            product.ImageUrl, product.Unit, product.Barcode, 0, false);
    }

    public async Task<Result> UpdateProductAsync(int id, UpdateProductRequest request, CancellationToken cancellationToken = default)
    {
        var product = await productRepository.GetByIdAsync(id, cancellationToken);
        if (product == null)
            return Error.NotFound("Product.NotFound", "Không tìm thấy sản phẩm.");

        // Check Category existence
        var category = await categoryRepository.GetByIdAsync(request.CategoryId, cancellationToken);
        if (category == null)
            return Error.NotFound("Category.NotFound", "Không tìm thấy danh mục được chỉ định.");
            
        if (!category.IsActive && product.CategoryId != request.CategoryId)
            return Error.Validation("Category.Inactive", "Danh mục mới đã bị vô hiệu hóa.");

        product.UpdateInformation(
            name: request.Name,
            sellingPrice: request.SellingPrice,
            costPrice: request.CostPrice,
            categoryId: request.CategoryId,
            description: request.Description,
            imageUrl: request.ImageUrl ?? product.ImageUrl,
            unit: request.Unit ?? product.Unit,
            barcode: request.Barcode ?? product.Barcode
        );

        productRepository.Update(product);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }

    public async Task<Result> ToggleStatusAsync(int id, CancellationToken cancellationToken = default)
    {
        var product = await productRepository.GetByIdAsync(id, cancellationToken);
        if (product == null)
            return Error.NotFound("Product.NotFound", "Không tìm thấy sản phẩm.");

        if (product.IsActive)
            product.Deactivate();
        else
        {
            // Optional: Validate if Category is active before allowing product activation
            var category = await categoryRepository.GetByIdAsync(product.CategoryId, cancellationToken);
            if (category == null || !category.IsActive)
            {
                 return Error.Validation("Category.Inactive", "Không thể kích hoạt sản phẩm vì danh mục cha đang bị khóa.");
            }
            product.Activate();
        }

        productRepository.Update(product);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }

    private static ProductDto MapToDto(Product product)
    {
        var available = product.Inventory?.AvailableQuantity ?? 0;
        return new(
            product.Id, product.SKU, product.Name, product.Description,
            product.SellingPrice, product.CostPrice, product.IsActive,
            product.CategoryId, product.Category?.Name ?? string.Empty,
            product.CreatedAt, product.UpdatedAt,
            product.ImageUrl, product.Unit, product.Barcode,
            available, available > 0);
    }
}
