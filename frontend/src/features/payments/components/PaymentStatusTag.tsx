import React from 'react';
import { Tag } from 'antd';
import type { PaymentStatus } from '../types';

interface Props {
  status?: PaymentStatus;
}

const statusConfig: Record<PaymentStatus, { color: string; label: string }> = {
  Pending: { color: 'warning', label: 'Chờ thanh toán' },
  Paid: { color: 'success', label: 'Đã thanh toán' },
  Failed: { color: 'error', label: 'Thất bại' },
  Refunded: { color: 'purple', label: 'Đã hoàn tiền' },
};

const PaymentStatusTag: React.FC<Props> = ({ status }) => {
  if (!status || !statusConfig[status]) {
    return <Tag>Không rõ</Tag>;
  }

  const { color, label } = statusConfig[status];
  return <Tag color={color}>{label}</Tag>;
};

export default PaymentStatusTag;
