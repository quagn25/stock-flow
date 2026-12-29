import React, { useState } from 'react';
import {
  Alert,
  Button,
  Descriptions,
  Divider,
  Drawer,
  Popconfirm,
  Skeleton,
  Space,
  Tag,
  Typography,
  message,
} from 'antd';
import {
  EditOutlined,
  KeyOutlined,
  LockOutlined,
  ReloadOutlined,
  SafetyOutlined,
  StopOutlined,
  UnlockOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import { useAppSelector } from '../../../../store/hooks';
import {
  useGetAdminUserByIdQuery,
  useUpdateAdminUserLockoutMutation,
  useUpdateAdminUserStatusMutation,
} from '../adminUsersApi';
import ChangeUserRoleModal from './ChangeUserRoleModal';
import LockoutUserModal from './LockoutUserModal';
import ResetPasswordResultModal from './ResetPasswordResultModal';

const { Text } = Typography;

export interface UserDetailDrawerProps {
  open: boolean;
  userId: string | null;
  onClose: () => void;
  onEdit: (userId: string) => void;
}

const getRoleColor = (role: string): string => {
  switch (role) {
    case 'Admin':
      return 'gold';
    case 'Staff':
      return 'blue';
    case 'Customer':
      return 'green';
    default:
      return 'default';
  }
};

const formatDateTime = (date?: string | null): string => {
  if (!date) return '—';
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleString('vi-VN');
};

const formatLockoutEnd = (date?: string | null): string => {
  if (!date) return '—';
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return '—';
  if (parsed.getUTCFullYear() >= 9999) return 'Vĩnh viễn';
  return parsed.toLocaleString('vi-VN');
};

const extractErrorMessage = (err: unknown): string => {
  if (err && typeof err === 'object' && 'data' in err) {
    const data = (err as { data?: { message?: string; description?: string; title?: string } }).data;
    if (data?.description) return data.description;
    if (data?.message) return data.message;
    if (data?.title) return data.title;
  }
  return 'Thao tác thất bại. Vui lòng thử lại.';
};

export const UserDetailDrawer: React.FC<UserDetailDrawerProps> = ({
  open,
  userId,
  onClose,
  onEdit,
}) => {
  const currentUserId = useAppSelector((state) => state.auth.user?.userId);
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [lockoutModalOpen, setLockoutModalOpen] = useState(false);
  const [resetPwdModalOpen, setResetPwdModalOpen] = useState(false);

  const {
    data: user,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetAdminUserByIdQuery(userId ?? '', {
    skip: !open || !userId,
  });

  const [updateStatus, { isLoading: isUpdatingStatus }] =
    useUpdateAdminUserStatusMutation();
  const [updateLockout, { isLoading: isUpdatingLockout }] =
    useUpdateAdminUserLockoutMutation();

  const isSelf = Boolean(user && currentUserId && user.id === currentUserId);

  const handleToggleActive = async () => {
    if (!user) return;
    try {
      await updateStatus({
        id: user.id,
        body: { isActive: !user.isActive },
      }).unwrap();
      message.success(
        user.isActive ? 'Đã vô hiệu hóa tài khoản.' : 'Đã kích hoạt lại tài khoản.'
      );
    } catch (err) {
      message.error(extractErrorMessage(err));
    }
  };

  const handleUnlock = async () => {
    if (!user) return;
    try {
      await updateLockout({
        id: user.id,
        body: { action: 'unlock' },
      }).unwrap();
      message.success('Đã mở khóa tạm thời tài khoản.');
    } catch (err) {
      message.error(extractErrorMessage(err));
    }
  };

  return (
    <>
      <Drawer
        title="Chi tiết người dùng"
        open={open}
        onClose={onClose}
        width={520}
        destroyOnHidden
        extra={
          user ? (
            <Button
              type="primary"
              icon={<EditOutlined />}
              onClick={() => onEdit(user.id)}
            >
              Chỉnh sửa
            </Button>
          ) : null
        }
      >
        {isLoading || (isFetching && !user) ? (
          <Skeleton active paragraph={{ rows: 8 }} />
        ) : isError ? (
          <Alert
            type="error"
            showIcon
            title="Không thể tải thông tin người dùng"
            description="Đã xảy ra lỗi khi tải chi tiết tài khoản. Vui lòng thử lại."
            action={
              <Button
                size="small"
                icon={<ReloadOutlined />}
                onClick={() => refetch()}
              >
                Thử lại
              </Button>
            }
          />
        ) : user ? (
          <>
            <Descriptions
              column={1}
              bordered
              size="small"
              styles={{ label: { width: 150, fontWeight: 600 } }}
            >
              <Descriptions.Item label="ID">
                <Text copyable={{ tooltips: ['Sao chép ID', 'Đã sao chép'] }} code>
                  {user.id}
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Họ tên">
                <Text strong>{user.fullName}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Email">
                <Text copyable={{ tooltips: ['Sao chép Email', 'Đã sao chép'] }}>
                  {user.email}
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Số điện thoại">
                {user.phoneNumber || <Text type="secondary">Chưa cập nhật</Text>}
              </Descriptions.Item>
              <Descriptions.Item label="Vai trò hiển thị">
                <Tag color={getRoleColor(user.role)}>{user.role}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Tất cả vai trò">
                <Space size={[4, 4]} wrap>
                  {user.roles.map((r) => (
                    <Tag key={r} color={getRoleColor(r)}>
                      {r}
                    </Tag>
                  ))}
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="Trạng thái">
                <Space size={[4, 4]} wrap>
                  <Tag color={user.isActive ? 'success' : 'default'}>
                    {user.isActive ? 'Đang hoạt động' : 'Ngừng hoạt động'}
                  </Tag>
                  {user.isLockedOut ? (
                    <Tag color="error">Đang khóa tạm thời</Tag>
                  ) : null}
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="Khóa tạm thời">
                {user.isLockedOut ? (
                  <Text type="danger">
                    Khóa đến: {formatLockoutEnd(user.lockoutEnd)}
                  </Text>
                ) : (
                  <Text type="secondary">Không bị khóa</Text>
                )}
              </Descriptions.Item>
              <Descriptions.Item label="Số lần đăng nhập sai">
                {user.accessFailedCount ?? 0}
              </Descriptions.Item>
              {user.customerCode ? (
                <Descriptions.Item label="Mã khách hàng">
                  <Text copyable={{ tooltips: ['Sao chép mã KH', 'Đã sao chép'] }} strong>
                    {user.customerCode}
                  </Text>
                </Descriptions.Item>
              ) : null}
              <Descriptions.Item label="Ngày tạo">
                {formatDateTime(user.createdAt)}
              </Descriptions.Item>
              <Descriptions.Item label="Cập nhật lần cuối">
                {formatDateTime(user.updatedAt)}
              </Descriptions.Item>
            </Descriptions>

            <Divider titlePlacement="start">Quản trị tài khoản</Divider>
            <Space wrap>
              <Button
                icon={<SafetyOutlined />}
                disabled={isSelf}
                onClick={() => setRoleModalOpen(true)}
              >
                Đổi vai trò
              </Button>

              {user.isLockedOut ? (
                <Button
                  icon={<UnlockOutlined />}
                  loading={isUpdatingLockout}
                  onClick={handleUnlock}
                >
                  Mở khóa lockout
                </Button>
              ) : (
                <Button
                  icon={<LockOutlined />}
                  danger
                  disabled={isSelf}
                  onClick={() => setLockoutModalOpen(true)}
                >
                  Khóa tạm thời
                </Button>
              )}

              <Popconfirm
                title={
                  user.isActive
                    ? 'Vô hiệu hóa tài khoản này?'
                    : 'Kích hoạt lại tài khoản này?'
                }
                description={
                  user.isActive
                    ? 'Tài khoản sẽ bị đăng xuất và không thể đăng nhập cho đến khi kích hoạt lại.'
                    : 'Tài khoản sẽ có thể đăng nhập trở lại.'
                }
                okText={user.isActive ? 'Vô hiệu hóa' : 'Kích hoạt'}
                cancelText="Hủy"
                okButtonProps={{ danger: user.isActive }}
                onConfirm={handleToggleActive}
                disabled={isSelf && user.isActive}
              >
                <Button
                  icon={user.isActive ? <StopOutlined /> : <CheckCircleOutlined />}
                  danger={user.isActive}
                  loading={isUpdatingStatus}
                  disabled={isSelf && user.isActive}
                >
                  {user.isActive ? 'Vô hiệu hóa' : 'Kích hoạt lại'}
                </Button>
              </Popconfirm>

              <Button
                icon={<KeyOutlined />}
                danger
                disabled={isSelf}
                onClick={() => setResetPwdModalOpen(true)}
              >
                Tạo mật khẩu ngẫu nhiên
              </Button>
            </Space>
            {isSelf ? (
              <div style={{ marginTop: 8 }}>
                <Text type="secondary">
                  Một số thao tác bị vô hiệu hóa đối với chính tài khoản của bạn.
                </Text>
              </div>
            ) : null}
          </>
        ) : null}
      </Drawer>

      <ChangeUserRoleModal
        open={roleModalOpen}
        user={user ?? null}
        onClose={() => setRoleModalOpen(false)}
      />
      <LockoutUserModal
        open={lockoutModalOpen}
        user={user ?? null}
        onClose={() => setLockoutModalOpen(false)}
      />
      <ResetPasswordResultModal
        open={resetPwdModalOpen}
        user={user ?? null}
        onClose={() => setResetPwdModalOpen(false)}
      />
    </>
  );
};

export default UserDetailDrawer;
