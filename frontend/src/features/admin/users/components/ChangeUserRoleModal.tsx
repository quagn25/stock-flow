import React, { useState } from 'react';
import { Alert, Modal, Radio, Space, Typography, message } from 'antd';
import { useUpdateAdminUserRoleMutation } from '../adminUsersApi';
import type { AdminUserDetail, AdminUserRole } from '../types';

const { Text } = Typography;

export interface ChangeUserRoleModalProps {
  open: boolean;
  user: AdminUserDetail | null;
  onClose: () => void;
}

const ROLE_OPTIONS: { value: AdminUserRole; label: string; description: string }[] = [
  {
    value: 'Admin',
    label: 'Admin',
    description: 'Toàn quyền quản trị hệ thống và người dùng',
  },
  {
    value: 'Staff',
    label: 'Staff',
    description: 'Nhân viên vận hành, xử lý đơn hàng và kho',
  },
  {
    value: 'Customer',
    label: 'Customer',
    description: 'Khách hàng mua sắm trên hệ thống',
  },
];

const extractErrorMessage = (err: unknown): string => {
  if (err && typeof err === 'object' && 'data' in err) {
    const data = (err as { data?: { message?: string; description?: string; title?: string } }).data;
    if (data?.description) return data.description;
    if (data?.message) return data.message;
    if (data?.title) return data.title;
  }
  return 'Không thể cập nhật vai trò. Vui lòng thử lại.';
};

const toValidRole = (role?: string): AdminUserRole =>
  role === 'Admin' || role === 'Staff' || role === 'Customer' ? role : 'Customer';

export const ChangeUserRoleModal: React.FC<ChangeUserRoleModalProps> = ({
  open,
  user,
  onClose,
}) => {
  const [selectedRole, setSelectedRole] = useState<AdminUserRole | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [updateRole, { isLoading }] = useUpdateAdminUserRoleMutation();

  const currentValue = selectedRole ?? toValidRole(user?.role);

  const handleClose = () => {
    setSelectedRole(null);
    setErrorMsg(null);
    onClose();
  };

  const handleSubmit = async () => {
    if (!user) return;
    setErrorMsg(null);
    try {
      await updateRole({ id: user.id, body: { role: currentValue } }).unwrap();
      message.success(`Đã đổi vai trò thành ${currentValue}.`);
      handleClose();
    } catch (err) {
      setErrorMsg(extractErrorMessage(err));
    }
  };

  return (
    <Modal
      title="Đổi vai trò người dùng"
      open={open}
      onCancel={handleClose}
      onOk={handleSubmit}
      okText="Lưu vai trò"
      cancelText="Hủy"
      confirmLoading={isLoading}
      destroyOnHidden
    >
      <Space direction="vertical" size="middle" style={{ width: '100%' }}>
        {user ? (
          <Text>
            Chọn 1 vai trò duy nhất cho <Text strong>{user.fullName}</Text> ({user.email}).
            Tất cả phiên đăng nhập cũ sẽ bị thu hồi sau khi đổi quyền.
          </Text>
        ) : null}

        {errorMsg ? <Alert type="error" showIcon message={errorMsg} /> : null}

        <Radio.Group
          value={currentValue}
          onChange={(e) => setSelectedRole(e.target.value as AdminUserRole)}
          style={{ width: '100%' }}
        >
          <Space direction="vertical" size="small" style={{ width: '100%' }}>
            {ROLE_OPTIONS.map((opt) => (
              <Radio key={opt.value} value={opt.value}>
                <Text strong>{opt.label}</Text>{' '}
                <Text type="secondary">— {opt.description}</Text>
              </Radio>
            ))}
          </Space>
        </Radio.Group>
      </Space>
    </Modal>
  );
};

export default ChangeUserRoleModal;
