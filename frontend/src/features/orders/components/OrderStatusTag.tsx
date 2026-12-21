import React from 'react';
import { Tag } from 'antd';
import type { OrderStatus } from '../types';

interface Props {
  status: OrderStatus | string | number;
}

const getStatusConfig = (status: OrderStatus | string | number) => {
  switch (status) {
    case 'Pending':
    case 1:
    case '1':
      return { color: 'warning', text: 'Chờ xác nhận' };
    case 'Confirmed':
    case 2:
    case '2':
      return { color: 'processing', text: 'Đã xác nhận' };
    case 'Processing':
    case 3:
    case '3':
      return { color: 'blue', text: 'Đang xử lý' };
    case 'Shipped':
    case 4:
    case '4':
      return { color: 'cyan', text: 'Đang giao' };
    case 'Completed':
    case 5:
    case '5':
      return { color: 'success', text: 'Hoàn thành' };
    case 'Cancelled':
    case 6:
    case '6':
      return { color: 'error', text: 'Đã hủy' };
    default:
      return { color: 'default', text: String(status || 'Unknown') };
  }
};

const OrderStatusTag: React.FC<Props> = ({ status }) => {
  const { color, text } = getStatusConfig(status);
  return <Tag color={color}>{text}</Tag>;
};

export default OrderStatusTag;
