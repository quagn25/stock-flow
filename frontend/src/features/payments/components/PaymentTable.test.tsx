import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import PaymentTable from './PaymentTable';
import type { PaymentDto } from '../types';

describe('PaymentTable Component', () => {
  const mockPayments: PaymentDto[] = [
    {
      id: 1,
      orderId: 101,
      orderCode: 'ORD-101',
      customerId: 5,
      customerName: 'Nguyễn Văn A',
      method: 'COD',
      status: 'Pending',
      amount: 150000,
      createdAt: '2026-10-12T00:00:00Z',
      allowedActions: ['confirm-cod', 'mark-failed'],
    },
    {
      id: 2,
      orderId: 102,
      orderCode: 'ORD-102',
      customerId: 6,
      customerName: 'Trần Thị B',
      method: 'BankTransfer',
      status: 'Pending',
      amount: 500000,
      createdAt: '2026-10-12T01:00:00Z',
      allowedActions: ['verify-bank-transfer', 'mark-failed'],
    },
    {
      id: 3,
      orderId: 103,
      orderCode: 'ORD-103',
      customerId: 7,
      customerName: 'Lê Văn C',
      method: 'VNPay',
      status: 'Paid',
      amount: 800000,
      transactionCode: 'VNP12345',
      paidAt: '2026-10-12T02:00:00Z',
      createdAt: '2026-10-12T01:30:00Z',
      allowedActions: ['refund'],
    },
  ];

  it('renders table headers and rows correctly', () => {
    render(
      <PaymentTable
        dataSource={mockPayments}
        loading={false}
        pagination={{ current: 1, pageSize: 10, total: 3 }}
        onChange={vi.fn()}
        onViewDetail={vi.fn()}
        onAction={vi.fn()}
      />
    );

    expect(screen.getByText('ORD-101')).toBeInTheDocument();
    expect(screen.getByText('Nguyễn Văn A')).toBeInTheDocument();
    expect(screen.getByText(/150.*đ/)).toBeInTheDocument();

    expect(screen.getByText('ORD-102')).toBeInTheDocument();
    expect(screen.getByText('Trần Thị B')).toBeInTheDocument();

    expect(screen.getByText('ORD-103')).toBeInTheDocument();
    expect(screen.getByText('Lê Văn C')).toBeInTheDocument();
    expect(screen.getByText('VNP12345')).toBeInTheDocument();
  });

  it('renders correct action buttons based on allowedActions', () => {
    const handleAction = vi.fn();
    render(
      <PaymentTable
        dataSource={mockPayments}
        loading={false}
        pagination={{ current: 1, pageSize: 10, total: 3 }}
        onChange={vi.fn()}
        onViewDetail={vi.fn()}
        onAction={handleAction}
      />
    );

    const codButton = screen.getByRole('button', { name: /Thu tiền/i });
    expect(codButton).toBeInTheDocument();
    fireEvent.click(codButton);
    expect(handleAction).toHaveBeenCalledWith('confirm-cod', mockPayments[0]);

    const verifyButton = screen.getByRole('button', { name: /Đối soát/i });
    expect(verifyButton).toBeInTheDocument();
    fireEvent.click(verifyButton);
    expect(handleAction).toHaveBeenCalledWith('verify-bank-transfer', mockPayments[1]);

    const refundButton = screen.getByRole('button', { name: /Hoàn tiền/i });
    expect(refundButton).toBeInTheDocument();
    fireEvent.click(refundButton);
    expect(handleAction).toHaveBeenCalledWith('refund', mockPayments[2]);

    const failedButtons = screen.getAllByRole('button', { name: /Thất bại/i });
    expect(failedButtons.length).toBe(2);
    fireEvent.click(failedButtons[0]);
    expect(handleAction).toHaveBeenCalledWith('mark-failed', mockPayments[0]);
  }, 15000);
});
