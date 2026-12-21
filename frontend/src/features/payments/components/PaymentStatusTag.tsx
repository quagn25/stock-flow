import React from 'react';
import { Tag } from 'antd';
import type { PaymentStatus } from '../types';

interface Props {
  status?: PaymentStatus | number | string;
}

const statusConfig: Record<PaymentStatus, { color: string; label: string }> = {
  Pending: { color: 'warning', label: 'Chờ thanh toán' },
  Paid: { color: 'success', label: 'Đã thanh toán' },
  Failed: { color: 'error', label: 'Thất bại' },
  Refunded: { color: 'purple', label: 'Đã hoàn tiền' },
};

const normalizePaymentStatus = (status?: PaymentStatus | number | string): PaymentStatus | undefined => {
  if (status === 1 || status === '1' || status === 'Pending') return 'Pending';
  if (status === 2 || status === '2' || status === 'Paid') return 'Paid';
  if (status === 3 || status === '3' || status === 'Failed') return 'Failed';
  if (status === 4 || status === '4' || status === 'Refunded') return 'Refunded';
  return undefined;
};

const PaymentStatusTag: React.FC<Props> = ({ status }) => {
  const normalized = normalizePaymentStatus(status);
  if (!normalized || !statusConfig[normalized]) {
    return <Tag>Không rõ</Tag>;
  }

  const { color, label } = statusConfig[normalized];
  return <Tag color={color}>{label}</Tag>;
};

export default PaymentStatusTag;
