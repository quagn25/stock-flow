import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import PaymentStatusTag from './PaymentStatusTag';

describe('Orders PaymentStatusTag Component', () => {
  it('renders numeric statuses correctly', () => {
    const { rerender } = render(<PaymentStatusTag status={1} />);
    expect(screen.getByText('Chờ thanh toán')).toBeDefined();

    rerender(<PaymentStatusTag status={2} />);
    expect(screen.getByText('Đã thanh toán')).toBeDefined();

    rerender(<PaymentStatusTag status={3} />);
    expect(screen.getByText('Thất bại')).toBeDefined();

    rerender(<PaymentStatusTag status={4} />);
    expect(screen.getByText('Đã hoàn tiền')).toBeDefined();
  });

  it('renders string statuses correctly', () => {
    const { rerender } = render(<PaymentStatusTag status="Pending" />);
    expect(screen.getByText('Chờ thanh toán')).toBeDefined();

    rerender(<PaymentStatusTag status="Paid" />);
    expect(screen.getByText('Đã thanh toán')).toBeDefined();
  });
});
