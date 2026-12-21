import type { ProductDto } from '../products/types';

export interface PosCheckoutItemRequest {
  productId: number;
  quantity: number;
  unitPrice?: number;
}

export interface PosCheckoutRequest {
  customerId?: number;
  customerName?: string;
  customerPhone?: string;
  items: PosCheckoutItemRequest[];
  paymentMethod: 'Cash' | 'BankTransfer';
  customerPaidAmount: number;
  discountAmount: number;
  transactionCode?: string;
  note?: string;
  idempotencyKey?: string;
}

export interface PosCheckoutItemDto {
  productId: number;
  productName: string;
  sku: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface PosCheckoutResponseDto {
  orderId: number;
  orderCode: string;
  createdAt: string;
  cashierName: string;
  customerName: string;
  customerPhone: string;
  subTotal: number;
  discountAmount: number;
  totalAmount: number;
  customerPaidAmount: number;
  changeAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  transactionCode?: string;
  note?: string;
  items: PosCheckoutItemDto[];
}

export interface PosCartItem {
  product: ProductDto;
  quantity: number;
  unitPrice: number;
  availableStock: number;
}
