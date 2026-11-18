import React from 'react';
import { Tag } from 'antd';
import type { PaymentMethod } from '../types';

interface Props {
  method?: PaymentMethod;
}

const methodConfig: Record<PaymentMethod, { color: string; label: string }> = {
  COD: { color: 'blue', label: 'COD' },
  BankTransfer: { color: 'cyan', label: 'Chuyển khoản' },
  VNPay: { color: 'geekblue', label: 'VNPay' },
  MoMo: { color: 'magenta', label: 'Ví MoMo' },
};

const PaymentMethodTag: React.FC<Props> = ({ method }) => {
  if (!method || !methodConfig[method]) {
    return <Tag>{method || 'N/A'}</Tag>;
  }

  const { color, label } = methodConfig[method];
  return <Tag color={color}>{label}</Tag>;
};

export default PaymentMethodTag;
