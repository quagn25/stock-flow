import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import PaymentStatusTag from './PaymentStatusTag';

describe('PaymentStatusTag Component', () => {
  it('renders Pending label correctly', () => {
    render(<PaymentStatusTag status="Pending" />);
    expect(screen.getByText('Chờ thanh toán')).toBeInTheDocument();
  });

  it('renders Paid label correctly', () => {
    render(<PaymentStatusTag status="Paid" />);
    expect(screen.getByText('Đã thanh toán')).toBeInTheDocument();
  });

  it('renders Failed label correctly', () => {
    render(<PaymentStatusTag status="Failed" />);
    expect(screen.getByText('Thất bại')).toBeInTheDocument();
  });

  it('renders Refunded label correctly', () => {
    render(<PaymentStatusTag status="Refunded" />);
    expect(screen.getByText('Đã hoàn tiền')).toBeInTheDocument();
  });

  it('renders fallback for undefined status', () => {
    render(<PaymentStatusTag status={undefined} />);
    expect(screen.getByText('Không rõ')).toBeInTheDocument();
  });
});
