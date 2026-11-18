export type NotificationType =
  | 'OrderConfirmed'
  | 'OrderShipped'
  | 'OrderCompleted'
  | 'OrderCancelled'
  | 'PaymentPaid'
  | 'PaymentFailed'
  | 'LowStockAlert'
  | 'PurchaseOrderReceived';

export interface NotificationDto {
  id: number;
  type: NotificationType;
  typeLabel: string;
  title: string;
  message: string;
  resourceUrl?: string;
  relatedEntityId?: number;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationListQuery {
  pageNumber?: number;
  pageSize?: number;
  isRead?: boolean;
}

export interface NotificationSummaryDto {
  unreadCount: number;
}
