export const PurchaseOrderStatus = {
  Draft: 1,
  Ordered: 2,
  Received: 3,
  Cancelled: 4,
} as const;

export type PurchaseOrderStatus = typeof PurchaseOrderStatus[keyof typeof PurchaseOrderStatus];

export interface PurchaseOrderItemDto {
  productId: number;
  productName: string;
  sku: string;
  quantity: number;
  unitCost: number;
  subTotal: number;
}

export interface PurchaseOrderDto {
  id: number;
  poCode: string;
  supplierId: number;
  supplierName: string;
  status: PurchaseOrderStatus;
  totalAmount: number;
  expectedDeliveryDate?: string;
  receivedDate?: string;
  createdByUserId: string;
  createdAt: string;
  updatedAt?: string;
  items: PurchaseOrderItemDto[];
}

export interface PurchaseOrderItemRequest {
  productId: number;
  quantity: number;
  unitCost: number;
}

export interface CreatePurchaseOrderDraftRequest {
  supplierId: number;
  expectedDeliveryDate?: string;
  items: PurchaseOrderItemRequest[];
}

export interface UpdatePurchaseOrderDraftRequest {
  expectedDeliveryDate?: string;
  items: PurchaseOrderItemRequest[];
}

export interface PurchaseOrderListQuery {
  searchTerm?: string;
  supplierId?: number;
  status?: PurchaseOrderStatus;
}
