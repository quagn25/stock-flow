export interface ProductDto {
  id: number;
  sku: string;
  name: string;
  description?: string;
  sellingPrice: number;
  costPrice: number;
  categoryId: number;
  categoryName: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateProductRequest {
  sku: string;
  name: string;
  description?: string;
  sellingPrice: number;
  costPrice: number;
  categoryId: number;
}

export interface UpdateProductRequest {
  sku: string;
  name: string;
  description?: string;
  sellingPrice: number;
  costPrice: number;
  categoryId: number;
}

export interface ProductListQuery {
  search?: string;
  categoryId?: number;
  isActive?: boolean;
}
