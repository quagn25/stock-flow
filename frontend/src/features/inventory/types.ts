export interface InventoryDto {
  productId: number;
  productName: string;
  sku: string;
  quantity: number;
  minimumStock: number;
  isLowStock: boolean;
  lastUpdatedAt: string | null;
}

export interface InventoryDetailDto extends InventoryDto {
  categoryName: string;
}

export interface InventoryTransactionDto {
  id: number;
  productId: number;
  productName: string;
  sku: string;
  type: string; // 'Import' | 'Sale' | 'OrderCancellationRestock' | 'ManualIssue' | 'AdjustmentIn' | 'AdjustmentOut'
  quantityChange: number;
  quantityAfter: number;
  createdAt: string;
  createdByUserId: string;
  createdByUserFullName: string | null;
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
  pageNumber?: number;
  pageSize?: number;
}

export interface InventoryListQuery extends PaginationQuery {
  searchTerm?: string;
  onlyLowStock?: boolean;
}

export interface InventoryTransactionQuery extends PaginationQuery {
  productId?: number;
  type?: string;
  fromDate?: string;
  toDate?: string;
  createdByUserId?: string;
  orderId?: number;
  purchaseOrderId?: number;
}

export interface LowStockQuery extends PaginationQuery {
}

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
