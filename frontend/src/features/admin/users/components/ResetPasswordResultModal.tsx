import React, { useState } from 'react';
import { Alert, Button, Input, Modal, Space, Typography, message } from 'antd';
import { CopyOutlined, KeyOutlined } from '@ant-design/icons';
import { useResetAdminUserPasswordMutation } from '../adminUsersApi';
import type { AdminUserDetail } from '../types';

const { Text } = Typography;

export interface ResetPasswordResultModalProps {
  open: boolean;
  user: AdminUserDetail | null;
  onClose: () => void;
}

const extractErrorMessage = (err: unknown): string => {
  if (err && typeof err === 'object' && 'data' in err) {
    const data = (err as { data?: { message?: string; description?: string; title?: string } }).data;
    if (data?.description) return data.description;
    if (data?.message) return data.message;
    if (data?.title) return data.title;
  }
  return 'Không thể đặt lại mật khẩu. Vui lòng thử lại.';
};

export const ResetPasswordResultModal: React.FC<ResetPasswordResultModalProps> = ({
  open,
  user,
  onClose,
}) => {
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(null);
  const [wasUnlocked, setWasUnlocked] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resetPassword, { isLoading }] = useResetAdminUserPasswordMutation();

  const handleClose = () => {
    setTemporaryPassword(null);
    setWasUnlocked(false);
    setErrorMsg(null);
    onClose();
  };

  const handleGenerate = async () => {
    if (!user) return;
    setErrorMsg(null);
    try {
      const res = await resetPassword(user.id).unwrap();
      setTemporaryPassword(res.temporaryPassword);
      setWasUnlocked(res.unlocked);
      message.success('Đã tạo mật khẩu mới và thu hồi phiên đăng nhập cũ.');
    } catch (err) {
      setErrorMsg(extractErrorMessage(err));
    }
  };

  const handleCopy = async () => {
    if (!temporaryPassword) return;
    try {
      await navigator.clipboard.writeText(temporaryPassword);
      message.success('Đã sao chép mật khẩu tạm.');
    } catch {
      message.warning('Không thể tự sao chép, vui lòng bôi đen và copy thủ công.');
    }
  };

  return (
    <Modal
      title="Đặt lại mật khẩu ngẫu nhiên"
      open={open}
      onCancel={handleClose}
      destroyOnHidden
      footer={
        temporaryPassword ? (
          <Button type="primary" onClick={handleClose}>
            Đóng
          </Button>
        ) : (
          <Space>
            <Button onClick={handleClose}>Hủy</Button>
            <Button
              type="primary"
              danger
              icon={<KeyOutlined />}
              loading={isLoading}
              onClick={handleGenerate}
            >
              Tạo mật khẩu ngẫu nhiên
            </Button>
          </Space>
        )
      }
    >
      <Space direction="vertical" size="middle" style={{ width: '100%' }}>
        {errorMsg ? <Alert type="error" showIcon message={errorMsg} /> : null}

        {!temporaryPassword ? (
          <Text>
            Hệ thống sẽ tạo mật khẩu ngẫu nhiên mạnh cho{' '}
            <Text strong>{user?.fullName}</Text> ({user?.email}), đồng thời thu hồi
            toàn bộ phiên đăng nhập cũ và mở khóa tạm thời nếu tài khoản đang bị lockout.
          </Text>
        ) : (
          <>
            <Alert
              type="warning"
              showIcon
              message="Mật khẩu này chỉ hiển thị 1 lần"
              description="Hãy sao chép và gửi an toàn cho người dùng. Sau khi đóng cửa sổ này, bạn sẽ không thể xem lại."
            />
            <Space.Compact style={{ width: '100%' }}>
              <Input
                readOnly
                value={temporaryPassword}
                aria-label="Mật khẩu tạm thời"
                style={{ fontFamily: 'monospace' }}
              />
              <Button icon={<CopyOutlined />} onClick={handleCopy}>
                Sao chép
              </Button>
            </Space.Compact>
            {wasUnlocked ? (
              <Text type="success">
                Tài khoản đang bị khóa tạm thời đã được mở khóa tự động.
              </Text>
            ) : null}
          </>
        )}
      </Space>
    </Modal>
  );
};

export default ResetPasswordResultModal;
