export type OrderStatus = 'Pending' | 'Confirmed' | 'Processing' | 'Shipped' | 'Completed' | 'Cancelled';
export type PaymentMethod = 'COD' | 'VNPay' | 'MoMo' | 'BankTransfer' | 'Cash';
export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';

export interface PaymentDto {
  id: number;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  transactionCode?: string;
  paidAt?: string;
}

export interface OrderItemDto {
  id: number;
  productId: number;
  productName: string;
  productSku: string;
  quantity: number;
  unitPrice: number;
  subTotal: number;
}

export interface OrderDto {
  id: number;
  orderCode: string;
  customerId: number;
  customerName: string;
  status: OrderStatus;
  subTotal: number;
  shippingFee: number;
  discountAmount: number;
  totalAmount: number;
  couponCode?: string;
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;

  // Logistics & Tracking (Giai đoạn 2)
  carrierName?: string;
  trackingCode?: string;
  estimatedDeliveryDate?: string;
  shippingNotes?: string;

  createdAt: string;
  updatedAt?: string;
  payment?: PaymentDto;
  items: OrderItemDto[];
  allowedActions: string[];
}

export interface UpdateShippingDetailsRequest {
  carrierName?: string;
  trackingCode?: string;
  estimatedDeliveryDate?: string;
  shippingNotes?: string;
}

export interface OrderListQuery {
  pageNumber?: number;
  pageSize?: number;
  search?: string;
  customerId?: number;
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
  paymentMethod?: PaymentMethod;
  fromDate?: string;
  toDate?: string;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}

export interface PagedList<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface CreateOrderItemRequest {
  productId: number;
  quantity: number;
}

export interface CreateOrderRequest {
  customerAddressId: number;
  paymentMethod: PaymentMethod;
  note?: string;
  couponCode?: string;
  items: CreateOrderItemRequest[];
}
