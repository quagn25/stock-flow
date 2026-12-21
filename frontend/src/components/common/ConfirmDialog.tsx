import React from 'react';
import { Modal, Popconfirm } from 'antd';
import type { PopconfirmProps } from 'antd';
import { ExclamationCircleOutlined } from '@ant-design/icons';

export interface ConfirmActionProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  onConfirm: () => void | Promise<void>;
  onCancel?: () => void;
  okText?: string;
  cancelText?: string;
  danger?: boolean;
  disabled?: boolean;
  loading?: boolean;
  placement?: PopconfirmProps['placement'];
  children: React.ReactElement;
}

/**
 * Component dùng chung cho các nút/công tắc thao tác nhanh cần hỏi xác nhận inline (Popconfirm).
 */
export const ConfirmAction: React.FC<ConfirmActionProps> = ({
  title,
  description,
  onConfirm,
  onCancel,
  okText = 'Xác nhận',
  cancelText = 'Hủy',
  danger = false,
  disabled = false,
  loading = false,
  placement = 'top',
  children,
}) => {
  if (disabled) {
    return children;
  }

  return (
    <Popconfirm
      title={title}
      description={description}
      onConfirm={onConfirm}
      onCancel={onCancel}
      okText={okText}
      cancelText={cancelText}
      okButtonProps={{ danger, loading }}
      placement={placement}
    >
      {children}
    </Popconfirm>
  );
};

export interface ConfirmModalProps {
  open: boolean;
  title: React.ReactNode;
  description?: React.ReactNode;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  okText?: string;
  cancelText?: string;
  danger?: boolean;
  loading?: boolean;
}

/**
 * Hộp thoại Modal xác nhận dùng chung cho các thao tác quan trọng (đăng xuất, ghi sổ kho...).
 */
export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  description,
  onConfirm,
  onCancel,
  okText = 'Xác nhận',
  cancelText = 'Hủy',
  danger = false,
  loading = false,
}) => {
  return (
    <Modal
      open={open}
      title={
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <ExclamationCircleOutlined style={{ color: danger ? '#ef4444' : '#f59e0b' }} />
          <span>{title}</span>
        </span>
      }
      onOk={onConfirm}
      onCancel={onCancel}
      okText={okText}
      cancelText={cancelText}
      okButtonProps={{ danger }}
      confirmLoading={loading}
      centered
      destroyOnHidden
    >
      {description && <div style={{ paddingTop: 4 }}>{description}</div>}
    </Modal>
  );
};
