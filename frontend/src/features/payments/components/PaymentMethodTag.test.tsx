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

  it('renders numeric method from backend correctly', () => {
    // 1: COD, 2: VNPay, 3: MoMo, 4: BankTransfer, 5: Cash
    const { rerender } = render(<PaymentMethodTag method={1} />);
    expect(screen.getByText('COD')).toBeInTheDocument();

    rerender(<PaymentMethodTag method={2} />);
    expect(screen.getByText('VNPay')).toBeInTheDocument();

    rerender(<PaymentMethodTag method={3} />);
    expect(screen.getByText('Ví MoMo')).toBeInTheDocument();

    rerender(<PaymentMethodTag method={4} />);
    expect(screen.getByText('Chuyển khoản')).toBeInTheDocument();

    rerender(<PaymentMethodTag method={5} />);
    expect(screen.getByText('Tiền mặt')).toBeInTheDocument();
  });
});
