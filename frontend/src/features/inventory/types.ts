export interface InventoryDto {
  productId: number;
  productName: string;
  productSKU?: string;
  sku?: string;
  quantity: number;
  reservedQuantity?: number;
  availableQuantity?: number;
  minimumStock: number;
  isLowStock: boolean;
  lastUpdatedAt?: string | null;
  lastUpdated?: string | null;
}

export interface InventoryDetailDto extends InventoryDto {
  categoryName?: string;
}

export interface InventoryTransactionDto {
  id: number;
  productId: number;
  productName: string;
  sku?: string;
  productSKU?: string;
  type: string | number; // 'Import' | 'Sale' | 'OrderCancellationRestock' | 'ManualIssue' | 'AdjustmentIn' | 'AdjustmentOut'
  typeName?: string;
  quantityChange: number;
  quantityAfter: number;
  createdAt: string;
  createdByUserId: string;
  createdByUserName?: string;
  createdByUserFullName?: string | null;
  orderId: number | null;
  purchaseOrderId: number | null;
  note: string | null;
}

export interface PagedList<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

export interface PaginationQuery {
  pageIndex?: number;
  pageNumber?: number;
  pageSize?: number;
}

export interface InventoryListQuery extends PaginationQuery {
  searchTerm?: string;
  onlyLowStock?: boolean;
  lowStockOnly?: boolean;
}

export interface InventoryTransactionQuery extends PaginationQuery {
  search?: string;
  productId?: number;
  type?: string | number;
  fromDate?: string;
  toDate?: string;
  createdByUserId?: string;
  orderId?: number;
  purchaseOrderId?: number;
}

export type LowStockQuery = PaginationQuery;

export interface AdjustInventoryRequest {
  productId: number;
  quantityChange: number;
  note: string;
}

export interface ManualIssueRequest {
  productId: number;
  quantity: number;
  note: string;
}

export interface StocktakeRequest {
  productId: number;
  countedQuantity: number;
  note: string;
}

export interface UpdateMinimumStockRequest {
  productId: number;
  minimumStock: number;
}

export interface InventoryBatchDto {
  id: number;
  productId: number;
  batchNumber: string;
  manufacturingDate: string | null;
  expiryDate: string | null;
  quantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  unitCost: number;
  status: string | number;
  daysUntilExpiry: number | null;
}
