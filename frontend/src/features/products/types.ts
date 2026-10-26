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
  imageUrl?: string;
  unit?: string;
  barcode?: string;
}

export interface CreateProductRequest {
  sku: string;
  name: string;
  description?: string;
  sellingPrice: number;
  costPrice: number;
  categoryId: number;
  imageUrl?: string;
  unit?: string;
  barcode?: string;
}

export interface UpdateProductRequest {
  sku: string;
  name: string;
  description?: string;
  sellingPrice: number;
  costPrice: number;
  categoryId: number;
  imageUrl?: string;
  unit?: string;
  barcode?: string;
}

export interface ProductListQuery {
  search?: string;
  categoryId?: number;
  isActive?: boolean;
}

export interface ProductImportError {
  rowNumber: number;
  sku: string;
  errorMessage: string;
}

export interface ProductImportResult {
  totalRows: number;
  createdCount: number;
  updatedCount: number;
  failedCount: number;
  errors: ProductImportError[];
}
