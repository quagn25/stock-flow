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

  it('renders numeric status from backend correctly', () => {
    // 1: Pending, 2: Paid, 3: Failed, 4: Refunded
    const { rerender } = render(<PaymentStatusTag status={1} />);
    expect(screen.getByText('Chờ thanh toán')).toBeInTheDocument();

    rerender(<PaymentStatusTag status={2} />);
    expect(screen.getByText('Đã thanh toán')).toBeInTheDocument();

    rerender(<PaymentStatusTag status={3} />);
    expect(screen.getByText('Thất bại')).toBeInTheDocument();

    rerender(<PaymentStatusTag status={4} />);
    expect(screen.getByText('Đã hoàn tiền')).toBeInTheDocument();
  });
});
