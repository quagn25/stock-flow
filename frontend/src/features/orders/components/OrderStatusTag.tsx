import React from 'react';
import { Tag } from 'antd';
import type { OrderStatus } from '../types';

interface Props {
  status: OrderStatus | string;
}

const getStatusConfig = (status: OrderStatus | string) => {
  switch (status) {
    case 'Pending':
      return { color: 'warning', text: 'Chờ xác nhận' };
    case 'Confirmed':
      return { color: 'processing', text: 'Đã xác nhận' };
    case 'Processing':
      return { color: 'blue', text: 'Đang xử lý' };
    case 'Shipped':
      return { color: 'cyan', text: 'Đang giao' };
    case 'Completed':
      return { color: 'success', text: 'Hoàn thành' };
    case 'Cancelled':
      return { color: 'error', text: 'Đã hủy' };
    default:
      return { color: 'default', text: status || 'Unknown' };
  }
};

const OrderStatusTag: React.FC<Props> = ({ status }) => {
  const { color, text } = getStatusConfig(status);
  return <Tag color={color}>{text}</Tag>;
};

export default OrderStatusTag;
