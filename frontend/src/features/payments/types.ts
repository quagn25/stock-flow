export type PaymentMethod = 'COD' | 'VNPay' | 'MoMo' | 'BankTransfer';
export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';
export type PaymentEventType = 'Created' | 'Paid' | 'Failed' | 'Refunded' | 'WebhookReceived';

export interface PaymentDto {
  id: number;
  orderId: number;
  orderCode: string;
  customerId: number;
  customerName: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  transactionCode?: string;
  paidAt?: string;
  failureReason?: string;
  refundReference?: string;
  refundedAt?: string;
  createdAt: string;
  updatedAt?: string;
  allowedActions: string[];
}

export interface PaymentEventDto {
  id: number;
  paymentId: number;
  eventType: PaymentEventType;
  previousStatus?: PaymentStatus;
  newStatus: PaymentStatus;
  amount: number;
  referenceCode?: string;
  provider: string;
  performedByUserId?: string;
  occurredAt: string;
  failureReason?: string;
}

export interface PaymentListQuery {
  pageNumber?: number;
  pageSize?: number;
  search?: string;
  status?: PaymentStatus;
  method?: PaymentMethod;
  orderId?: number;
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

export interface ConfirmCodRequest {
  note?: string;
}

export interface VerifyBankTransferRequest {
  transactionCode: string;
  receivedAmount: number;
  note?: string;
}

export interface MarkPaymentFailedRequest {
  reason: string;
}

export interface RefundPaymentRequest {
  refundReference: string;
  reason: string;
}

export interface PaymentSummaryDto {
  pendingCount: number;
  pendingAmount: number;
  paidCount: number;
  paidAmount: number;
  failedCount: number;
  refundedCount: number;
  refundedAmount: number;
}
