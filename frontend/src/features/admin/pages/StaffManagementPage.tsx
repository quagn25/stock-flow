import React, { useMemo, useState } from 'react';
import {
  Avatar,
  Button,
  Card,
  Empty,
  Form,
  Input,
  Modal,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  LockOutlined,
  MailOutlined,
  PhoneOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons';
import {
  useCreateStaffAccountMutation,
  useGetStaffAccountsQuery,
  type StaffAccount,
} from '../staffApi';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';

const { Title, Text } = Typography;

interface CreateStaffFormValues {
  fullName: string;
  email: string;
  phoneNumber?: string;
  password: string;
  confirmPassword: string;
}

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || 'NV';
};

const getApiErrorMessage = (error: unknown): string => {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = (
      error as {
        data?: {
          description?: string;
          detail?: string;
          message?: string;
          title?: string;
          errors?: Record<string, string[]>;
        };
      }
    ).data;
    if (data?.errors && typeof data.errors === 'object') {
      const firstError = Object.values(data.errors).flat().find(Boolean);
      if (firstError) return firstError;
    }
    if (data?.description) return data.description;
    if (data?.detail) return data.detail;
    if (data?.message) return data.message;
    if (data?.title) return data.title;
  }
  return 'Không thể tạo tài khoản nhân viên. Vui lòng thử lại.';
};

export const StaffManagementPage: React.FC = () => {
  useDocumentTitle('Quản lý nhân viên');
  const [searchText, setSearchText] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form] = Form.useForm<CreateStaffFormValues>();

  const { data: staffList = [], isLoading, isFetching, refetch } = useGetStaffAccountsQuery();
  const [createStaffAccount, { isLoading: isCreating }] = useCreateStaffAccountMutation();

  const filteredStaff = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    if (!query) return staffList;
    return staffList.filter(
      (item) =>
        item.fullName.toLowerCase().includes(query) ||
        item.email.toLowerCase().includes(query) ||
        (item.phoneNumber ?? '').toLowerCase().includes(query)
    );
  }, [staffList, searchText]);

  const handleOpenModal = () => {
    form.resetFields();
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    if (isCreating) return;
    setModalOpen(false);
    form.resetFields();
  };

  const handleCreate = async (values: CreateStaffFormValues) => {
    try {
      await createStaffAccount({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        phoneNumber: values.phoneNumber?.trim() || null,
        password: values.password,
      }).unwrap();

      message.success('Đã tạo tài khoản nhân viên thành công!');
      setModalOpen(false);
      form.resetFields();
    } catch (error) {
      message.error(getApiErrorMessage(error));
    }
  };

  const columns: ColumnsType<StaffAccount> = [
    {
      title: 'Nhân viên',
      dataIndex: 'fullName',
      key: 'fullName',
      render: (fullName: string) => (
        <Space size={10}>
          <Avatar
            style={{
              backgroundColor: '#10b981',
              color: '#ffffff',
              fontWeight: 600,
              fontSize: 12,
            }}
          >
            {getInitials(fullName)}
          </Avatar>
          <Text strong>{fullName}</Text>
        </Space>
      ),
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
      render: (email: string) => <Text copyable={{ tooltips: ['Sao chép', 'Đã sao chép'] }}>{email}</Text>,
    },
    {
      title: 'Số điện thoại',
      dataIndex: 'phoneNumber',
      key: 'phoneNumber',
      render: (phone?: string | null) => phone || <Text type="secondary">Chưa cập nhật</Text>,
    },
    {
      title: 'Vai trò',
      dataIndex: 'roles',
      key: 'roles',
      render: (roles: string[]) => (
        <Space size={4} wrap>
          {roles.map((role) => (
            <Tag key={role} color={role === 'Admin' ? 'gold' : 'blue'}>
              {role === 'Staff' ? 'Nhân viên' : role}
            </Tag>
          ))}
        </Space>
      ),
    },
    {
      title: 'Trạng thái',
      key: 'status',
      render: (_: unknown, record: StaffAccount) => {
        if (!record.isActive) return <Tag color="default">Ngừng hoạt động</Tag>;
        if (record.isLockedOut) return <Tag color="error">Tạm khóa</Tag>;
        return <Tag color="success">Đang hoạt động</Tag>;
      },
    },
  ];

  return (
    <div>
      {/* Header */}
      <div
        style={{
          marginBottom: 20,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <div>
          <Title level={3} style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <TeamOutlined style={{ color: '#10b981' }} />
            Quản lý nhân viên
          </Title>
          <Text type="secondary" style={{ fontSize: 14 }}>
            Danh sách tài khoản nhân viên và cấp mới tài khoản truy cập phân hệ Staff
          </Text>
        </div>

        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={handleOpenModal}
          style={{ borderRadius: 8, fontWeight: 600 }}
        >
          Tạo tài khoản nhân viên
        </Button>
      </div>

      {/* Table Card */}
      <Card style={{ borderRadius: 12 }}>
        <div
          style={{
            marginBottom: 16,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="Tìm theo họ tên, email, số điện thoại..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{ maxWidth: 340, borderRadius: 8 }}
          />
          <Space>
            <Text type="secondary">
              Tổng cộng: <strong>{filteredStaff.length}</strong> nhân viên
            </Text>
            <Tooltip title="Làm mới danh sách">
              <Button
                icon={<ReloadOutlined spin={isFetching} />}
                onClick={() => refetch()}
                aria-label="Làm mới danh sách nhân viên"
              />
            </Tooltip>
          </Space>
        </div>

        <Table<StaffAccount>
          rowKey="id"
          columns={columns}
          dataSource={filteredStaff}
          loading={isLoading || isFetching}
          scroll={{ x: 640 }}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showTotal: (total) => `${total} nhân viên`,
          }}
          locale={{
            emptyText: (
              <Empty
                description="Chưa có tài khoản nhân viên nào"
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              />
            ),
          }}
        />
      </Card>

      {/* Create Staff Modal */}
      <Modal
        title={
          <Space>
            <TeamOutlined style={{ color: '#10b981' }} />
            <span>Tạo tài khoản nhân viên mới</span>
          </Space>
        }
        open={modalOpen}
        onCancel={handleCloseModal}
        onOk={() => form.submit()}
        okText="Tạo tài khoản"
        cancelText="Hủy"
        confirmLoading={isCreating}
        destroyOnHidden
      >
        <Form<CreateStaffFormValues>
          form={form}
          layout="vertical"
          onFinish={handleCreate}
          style={{ marginTop: 12 }}
          autoComplete="off"
        >
          <Form.Item
            name="fullName"
            label="Họ và tên"
            rules={[
              { required: true, whitespace: true, message: 'Vui lòng nhập họ và tên nhân viên' },
              { max: 100, message: 'Họ và tên không được vượt quá 100 ký tự' },
            ]}
          >
            <Input
              prefix={<UserOutlined />}
              placeholder="Ví dụ: Nguyễn Văn An"
              maxLength={100}
            />
          </Form.Item>

          <Form.Item
            name="email"
            label="Email"
            rules={[
              { required: true, whitespace: true, message: 'Vui lòng nhập email' },
              { type: 'email', message: 'Email không đúng định dạng' },
            ]}
          >
            <Input
              prefix={<MailOutlined />}
              placeholder="nhanvien@stockflow.vn"
              autoComplete="off"
            />
          </Form.Item>

          <Form.Item
            name="phoneNumber"
            label="Số điện thoại (tùy chọn)"
            rules={[
              {
                pattern: /^(03|05|07|08|09)\d{8}$/,
                message: 'Số điện thoại không hợp lệ (10 chữ số, bắt đầu bằng 03, 05, 07, 08, 09)',
              },
            ]}
          >
            <Input
              prefix={<PhoneOutlined />}
              placeholder="0912345678"
              maxLength={10}
            />
          </Form.Item>

          <Form.Item
            name="password"
            label="Mật khẩu"
            rules={[
              { required: true, message: 'Vui lòng nhập mật khẩu' },
              { min: 8, message: 'Mật khẩu phải có ít nhất 8 ký tự' },
              {
                pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z0-9]).+$/,
                message: 'Mật khẩu phải gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt',
              },
            ]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="Tối thiểu 8 ký tự (gồm Hoa, thường, số, ký tự đặc biệt)"
              autoComplete="new-password"
            />
          </Form.Item>

          <Form.Item
            name="confirmPassword"
            label="Xác nhận mật khẩu"
            dependencies={['password']}
            rules={[
              { required: true, message: 'Vui lòng xác nhận mật khẩu' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('password') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('Mật khẩu xác nhận không khớp'));
                },
              }),
            ]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="Nhập lại mật khẩu"
              autoComplete="new-password"
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default StaffManagementPage;
