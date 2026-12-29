import React, { useState } from 'react';
import { Alert, Modal, Radio, Space, Typography, message } from 'antd';
import { useUpdateAdminUserLockoutMutation } from '../adminUsersApi';
import type { AdminUserDetail, LockoutDuration } from '../types';

const { Text } = Typography;

export interface LockoutUserModalProps {
  open: boolean;
  user: AdminUserDetail | null;
  onClose: () => void;
}

const DURATION_OPTIONS: { value: LockoutDuration; label: string }[] = [
  { value: '15m', label: '15 phút' },
  { value: '1h', label: '1 giờ' },
  { value: '24h', label: '24 giờ' },
  { value: 'permanent', label: 'Vĩnh viễn (cho đến khi Admin mở khóa)' },
];

const extractErrorMessage = (err: unknown): string => {
  if (err && typeof err === 'object' && 'data' in err) {
    const data = (err as { data?: { message?: string; description?: string; title?: string } }).data;
    if (data?.description) return data.description;
    if (data?.message) return data.message;
    if (data?.title) return data.title;
  }
  return 'Không thể khóa tài khoản. Vui lòng thử lại.';
};

export const LockoutUserModal: React.FC<LockoutUserModalProps> = ({
  open,
  user,
  onClose,
}) => {
  const [duration, setDuration] = useState<LockoutDuration>('1h');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [updateLockout, { isLoading }] = useUpdateAdminUserLockoutMutation();

  const handleClose = () => {
    setDuration('1h');
    setErrorMsg(null);
    onClose();
  };

  const handleSubmit = async () => {
    if (!user) return;
    setErrorMsg(null);
    try {
      await updateLockout({
        id: user.id,
        body: { action: 'lock', duration },
      }).unwrap();
      message.success('Đã khóa tài khoản và thu hồi phiên đăng nhập.');
      handleClose();
    } catch (err) {
      setErrorMsg(extractErrorMessage(err));
    }
  };

  return (
    <Modal
      title="Khóa tạm thời tài khoản"
      open={open}
      onCancel={handleClose}
      onOk={handleSubmit}
      okText="Xác nhận khóa"
      okButtonProps={{ danger: true }}
      cancelText="Hủy"
      confirmLoading={isLoading}
      destroyOnHidden
    >
      <Space direction="vertical" size="middle" style={{ width: '100%' }}>
        {user ? (
          <Text>
            Chọn thời lượng khóa tài khoản <Text strong>{user.fullName}</Text> ({user.email}).
            Người dùng sẽ bị đăng xuất ngay lập tức.
          </Text>
        ) : null}

        {errorMsg ? <Alert type="error" showIcon message={errorMsg} /> : null}

        <Radio.Group
          value={duration}
          onChange={(e) => setDuration(e.target.value as LockoutDuration)}
        >
          <Space direction="vertical" size="small">
            {DURATION_OPTIONS.map((opt) => (
              <Radio key={opt.value} value={opt.value}>
                {opt.label}
              </Radio>
            ))}
          </Space>
        </Radio.Group>
      </Space>
    </Modal>
  );
};

export default LockoutUserModal;
