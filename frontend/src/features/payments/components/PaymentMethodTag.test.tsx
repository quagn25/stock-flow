import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import PaymentMethodTag from './PaymentMethodTag';

describe('PaymentMethodTag Component', () => {
  it('renders COD correctly', () => {
    render(<PaymentMethodTag method="COD" />);
    expect(screen.getByText('COD')).toBeInTheDocument();
  });

  it('renders BankTransfer as Chuyển khoản', () => {
    render(<PaymentMethodTag method="BankTransfer" />);
    expect(screen.getByText('Chuyển khoản')).toBeInTheDocument();
  });

  it('renders VNPay correctly', () => {
    render(<PaymentMethodTag method="VNPay" />);
    expect(screen.getByText('VNPay')).toBeInTheDocument();
  });

  it('renders MoMo as Ví MoMo', () => {
    render(<PaymentMethodTag method="MoMo" />);
    expect(screen.getByText('Ví MoMo')).toBeInTheDocument();
  });
});
