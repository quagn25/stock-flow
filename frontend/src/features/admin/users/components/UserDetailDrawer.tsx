import React from 'react';
import {
  Alert,
  Button,
  Descriptions,
  Drawer,
  Skeleton,
  Space,
  Tag,
  Typography,
} from 'antd';
import { EditOutlined, ReloadOutlined } from '@ant-design/icons';
import { useGetAdminUserByIdQuery } from '../adminUsersApi';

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

export const UserDetailDrawer: React.FC<UserDetailDrawerProps> = ({
  open,
  userId,
  onClose,
  onEdit,
}) => {
  const {
    data: user,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetAdminUserByIdQuery(userId ?? '', {
    skip: !open || !userId,
  });

  return (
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
            <Tag color={user.isActive ? 'success' : 'default'}>
              {user.isActive ? 'Đang hoạt động' : 'Ngừng hoạt động'}
            </Tag>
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
      ) : null}
    </Drawer>
  );
};

export default UserDetailDrawer;
