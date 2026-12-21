import React from 'react';
import { Tag } from 'antd';
import type { PaymentMethod } from '../types';

interface Props {
  method?: PaymentMethod | string | number;
}

const methodConfig: Record<string, { color: string; label: string }> = {
  COD: { color: 'blue', label: 'COD' },
  BankTransfer: { color: 'cyan', label: 'Chuyển khoản' },
  VNPay: { color: 'geekblue', label: 'VNPay' },
  MoMo: { color: 'magenta', label: 'Ví MoMo' },
  Cash: { color: 'green', label: 'Tiền mặt' },
};

const normalizePaymentMethod = (method?: PaymentMethod | string | number): string | undefined => {
  if (method === 1 || method === '1' || method === 'COD') return 'COD';
  if (method === 2 || method === '2' || method === 'VNPay') return 'VNPay';
  if (method === 3 || method === '3' || method === 'MoMo') return 'MoMo';
  if (method === 4 || method === '4' || method === 'BankTransfer') return 'BankTransfer';
  if (method === 5 || method === '5' || method === 'Cash') return 'Cash';
  return typeof method === 'string' ? method : undefined;
};

const PaymentMethodTag: React.FC<Props> = ({ method }) => {
  const normalized = normalizePaymentMethod(method);
  if (!normalized || !methodConfig[normalized]) {
    return <Tag>{normalized || method || 'N/A'}</Tag>;
  }

  const { color, label } = methodConfig[normalized];
  return <Tag color={color}>{label}</Tag>;
};

export default PaymentMethodTag;
