import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import OrderStatusTag from './OrderStatusTag';

describe('OrderStatusTag Component', () => {
  it('renders string status correctly', () => {
    const { rerender } = render(<OrderStatusTag status="Pending" />);
    expect(screen.getByText('Chờ xác nhận')).toBeInTheDocument();

    rerender(<OrderStatusTag status="Confirmed" />);
    expect(screen.getByText('Đã xác nhận')).toBeInTheDocument();

    rerender(<OrderStatusTag status="Processing" />);
    expect(screen.getByText('Đang xử lý')).toBeInTheDocument();

    rerender(<OrderStatusTag status="Shipped" />);
    expect(screen.getByText('Đang giao')).toBeInTheDocument();

    rerender(<OrderStatusTag status="Completed" />);
    expect(screen.getByText('Hoàn thành')).toBeInTheDocument();

    rerender(<OrderStatusTag status="Cancelled" />);
    expect(screen.getByText('Đã hủy')).toBeInTheDocument();
  });

  it('renders numeric status from backend correctly', () => {
    // 1: Pending, 2: Confirmed, 3: Processing, 4: Shipped, 5: Completed, 6: Cancelled
    const { rerender } = render(<OrderStatusTag status={1} />);
    expect(screen.getByText('Chờ xác nhận')).toBeInTheDocument();

    rerender(<OrderStatusTag status={2} />);
    expect(screen.getByText('Đã xác nhận')).toBeInTheDocument();

    rerender(<OrderStatusTag status={3} />);
    expect(screen.getByText('Đang xử lý')).toBeInTheDocument();

    rerender(<OrderStatusTag status={4} />);
    expect(screen.getByText('Đang giao')).toBeInTheDocument();

    rerender(<OrderStatusTag status={5} />);
    expect(screen.getByText('Hoàn thành')).toBeInTheDocument();

    rerender(<OrderStatusTag status={6} />);
    expect(screen.getByText('Đã hủy')).toBeInTheDocument();
  });
});
