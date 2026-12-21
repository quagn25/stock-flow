import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from 'antd';
import { ConfirmAction, ConfirmModal } from './ConfirmDialog';

describe('ConfirmDialog components', () => {
  it('ConfirmAction triggers onConfirm only after confirming', async () => {
    const onConfirm = vi.fn();

    render(
      <ConfirmAction title="Xác nhận xóa?" onConfirm={onConfirm}>
        <Button>Xóa</Button>
      </ConfirmAction>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Xóa' }));
    expect(onConfirm).not.toHaveBeenCalled();

    const confirmBtn = await screen.findByRole('button', { name: 'Xác nhận' });
    fireEvent.click(confirmBtn);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('ConfirmModal renders title and calls onConfirm/onCancel appropriately', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    render(
      <ConfirmModal
        open={true}
        title="Xác nhận đăng xuất?"
        description="Bạn sẽ cần đăng nhập lại."
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    expect(screen.getByText('Xác nhận đăng xuất?')).toBeInTheDocument();
    expect(screen.getByText('Bạn sẽ cần đăng nhập lại.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Hủy' }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
