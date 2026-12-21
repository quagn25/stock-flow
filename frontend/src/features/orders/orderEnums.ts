export type CanonicalPaymentMethod = 'COD' | 'VNPay' | 'MoMo' | 'BankTransfer' | 'Cash';
export type CanonicalPaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';
export type CanonicalPaymentEventType = 'Created' | 'Paid' | 'Failed' | 'Refunded' | 'WebhookReceived';

const PAYMENT_METHOD_CODE: Record<CanonicalPaymentMethod, number> = {
  COD: 1,
  VNPay: 2,
  MoMo: 3,
  BankTransfer: 4,
  Cash: 5,
};

const CODE_TO_PAYMENT_METHOD: Record<string, CanonicalPaymentMethod> = {
  '1': 'COD',
  cod: 'COD',
  '2': 'VNPay',
  vnpay: 'VNPay',
  '3': 'MoMo',
  momo: 'MoMo',
  '4': 'BankTransfer',
  banktransfer: 'BankTransfer',
  '5': 'Cash',
  cash: 'Cash',
};

const PAYMENT_METHOD_LABEL: Record<CanonicalPaymentMethod, string> = {
  COD: 'Thanh toán tiền mặt khi nhận hàng (COD)',
  VNPay: 'Cổng thanh toán VNPay',
  MoMo: 'Ví điện tử MoMo',
  BankTransfer: 'Chuyển khoản ngân hàng',
  Cash: 'Tiền mặt tại quầy',
};

const CODE_TO_PAYMENT_STATUS: Record<string, CanonicalPaymentStatus> = {
  '1': 'Pending',
  pending: 'Pending',
  '2': 'Paid',
  paid: 'Paid',
  '3': 'Failed',
  failed: 'Failed',
  '4': 'Refunded',
  refunded: 'Refunded',
};

const PAYMENT_STATUS_LABEL: Record<CanonicalPaymentStatus, string> = {
  Pending: 'Chờ thanh toán',
  Paid: 'Đã thanh toán',
  Failed: 'Thanh toán thất bại',
  Refunded: 'Đã hoàn tiền',
};

const CODE_TO_EVENT_TYPE: Record<string, CanonicalPaymentEventType> = {
  '1': 'Created',
  created: 'Created',
  '2': 'Paid',
  paid: 'Paid',
  '3': 'Failed',
  failed: 'Failed',
  '4': 'Refunded',
  refunded: 'Refunded',
  '5': 'WebhookReceived',
  webhookreceived: 'WebhookReceived',
};

const PAYMENT_EVENT_META: Record<CanonicalPaymentEventType, { label: string; color: string }> = {
  Created: { label: 'Khởi tạo thanh toán', color: 'blue' },
  Paid: { label: 'Thanh toán thành công', color: 'green' },
  Failed: { label: 'Thanh toán thất bại', color: 'red' },
  Refunded: { label: 'Đã hoàn tiền', color: 'purple' },
  WebhookReceived: { label: 'Nhận phản hồi cổng TT', color: 'cyan' },
};

export const normalizePaymentMethod = (value?: string | number | null): CanonicalPaymentMethod | null => {
  if (value === null || value === undefined) return null;
  return CODE_TO_PAYMENT_METHOD[String(value).trim().toLowerCase()] ?? null;
};

export const toPaymentMethodCode = (value: string | number): number => {
  const canonical = normalizePaymentMethod(value);
  return canonical ? PAYMENT_METHOD_CODE[canonical] : Number(value);
};

export const getPaymentMethodLabel = (value?: string | number | null): string => {
  const canonical = normalizePaymentMethod(value);
  return canonical ? PAYMENT_METHOD_LABEL[canonical] : 'Không xác định';
};

export const normalizePaymentStatus = (value?: string | number | null): CanonicalPaymentStatus | null => {
  if (value === null || value === undefined) return null;
  return CODE_TO_PAYMENT_STATUS[String(value).trim().toLowerCase()] ?? null;
};

export const getPaymentStatusLabel = (value?: string | number | null): string => {
  const canonical = normalizePaymentStatus(value);
  return canonical ? PAYMENT_STATUS_LABEL[canonical] : String(value ?? 'Không xác định');
};

export const getPaymentEventMeta = (value?: string | number | null): { label: string; color: string } => {
  if (value === null || value === undefined) return { label: 'Sự kiện khác', color: 'gray' };
  const canonical = CODE_TO_EVENT_TYPE[String(value).trim().toLowerCase()];
  return canonical ? PAYMENT_EVENT_META[canonical] : { label: String(value), color: 'gray' };
};
