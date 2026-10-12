import React from 'react';
import { Tag } from 'antd';
import type { PaymentStatus } from '../types';

interface Props {
  status?: PaymentStatus | string;
}

const PaymentStatusTag: React.FC<Props> = ({ status }) => {
  if (!status) return <Tag>Unknown</Tag>;

  let color = 'default';
  let text = status;

  switch (status) {
    case 'Pending':
      color = 'warning';
      text = 'Chờ thanh toán';
      break;
    case 'Paid':
      color = 'success';
      text = 'Đã thanh toán';
      break;
    case 'Failed':
      color = 'error';
      text = 'Thất bại';
      break;
    case 'Refunded':
      color = 'purple';
      text = 'Đã hoàn tiền';
      break;
  }

  return <Tag color={color}>{text}</Tag>;
};

export default PaymentStatusTag;
