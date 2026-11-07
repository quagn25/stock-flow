import React from 'react';
import { Card, Form, Input, Button, Row, Col, Typography, Tag, Space, Avatar, message, Alert, Divider } from 'antd';
import {
  UserOutlined,
  LockOutlined,
  MailOutlined,
  PhoneOutlined,
  IdcardOutlined,
  CheckCircleOutlined,
  ShopOutlined,
  InboxOutlined,
  ShoppingCartOutlined,
} from '@ant-design/icons';
import { useAppSelector } from '../../../store/hooks';
import { useGetMeQuery, useChangePasswordMutation } from '../../auth/authApi';
import type { ChangePasswordRequest } from '../../auth/types';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';

const { Title, Text, Paragraph } = Typography;

export const StaffProfilePage: React.FC = () => {
  useDocumentTitle('Hồ Sơ Nhân Viên');
  const [form] = Form.useForm();
  const authUser = useAppSelector((state) => state.auth.user);
  const { data: meData, isLoading: isFetchingMe } = useGetMeQuery();
  const [changePassword, { isLoading: isChangingPassword }] = useChangePasswordMutation();

  const userFullName = meData?.fullName || authUser?.fullName || 'Nhân Viên Cửa Hàng';
  const userEmail = meData?.email || authUser?.email || 'staff@stockflow.vn';
  const userRoles = meData?.roles || authUser?.roles || ['Staff'];
  const userPhone = meData?.phoneNumber || 'Chưa cập nhật';

  const userInitials = React.useMemo(() => {
    const parts = userFullName.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return userFullName.slice(0, 2).toUpperCase();
  }, [userFullName]);

  const handleChangePassword = async (values: ChangePasswordRequest) => {
    try {
      const res = await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword,
      }).unwrap();

      message.success(res?.message || 'Đổi mật khẩu tài khoản thành công!');
      form.resetFields();
    } catch (err: unknown) {
      const errorObj = err as { data?: { message?: string; description?: string } };
      const errorMessage =
        errorObj?.data?.description ||
        errorObj?.data?.message ||
        'Đổi mật khẩu thất bại. Vui lòng kiểm tra lại mật khẩu hiện tại!';
      message.error(errorMessage);
    }
  };

  return (
    <div style={{ padding: '4px 0 24px 0' }}>
      {/* Page Title */}
      <div style={{ marginBottom: 20 }}>
        <Title level={3} style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
          <UserOutlined style={{ color: '#0284c7' }} />
          Hồ Sơ Cá Nhân & Bảo Mật Ca Trực (Staff)
        </Title>
        <Text type="secondary" style={{ fontSize: 14 }}>
          Xem thông tin ca trực của nhân viên và cập nhật mật khẩu đăng nhập tài khoản
        </Text>
      </div>

      <Row gutter={[24, 24]}>
        {/* Left Column: Staff Profile Card */}
        <Col xs={24} lg={10}>
          <Card
            loading={isFetchingMe}
            style={{ borderRadius: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.04)' }}
          >
            {/* User Header */}
            <div style={{ textAlign: 'center', padding: '16px 0 20px 0' }}>
              <Avatar
                size={84}
                style={{
                  background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                  fontSize: 28,
                  fontWeight: 700,
                  boxShadow: '0 6px 16px rgba(2, 132, 199, 0.3)',
                  marginBottom: 12,
                }}
              >
                {userInitials}
              </Avatar>
              <Title level={4} style={{ margin: '0 0 4px 0' }}>
                {userFullName}
              </Title>
              <Space orientation="horizontal" size={6} wrap style={{ justifyContent: 'center', marginBottom: 8 }}>
                {userRoles.map((role) => (
                  <Tag key={role} color="blue" style={{ fontSize: 12, padding: '2px 10px', borderRadius: 12 }}>
                    {role === 'Staff' ? 'Nhân Viên Bán Hàng & Kho' : role}
                  </Tag>
                ))}
                <Tag color="success" style={{ fontSize: 12, padding: '2px 10px', borderRadius: 12 }}>
                  <CheckCircleOutlined /> Ca trực mở
                </Tag>
              </Space>
              <Paragraph type="secondary" style={{ fontSize: 13, margin: 0 }}>
                Nhân viên được phân quyền vận hành quầy POS, tiếp nhận đơn hàng và quản lý kho
              </Paragraph>
            </div>

            <Divider style={{ margin: '12px 0 16px 0' }} />

            {/* Details List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <MailOutlined style={{ fontSize: 16, color: '#64748b' }} />
                <div>
                  <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>Email tài khoản</Text>
                  <Text strong style={{ fontSize: 13 }}>{userEmail}</Text>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <PhoneOutlined style={{ fontSize: 16, color: '#64748b' }} />
                <div>
                  <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>Số điện thoại</Text>
                  <Text strong style={{ fontSize: 13 }}>{userPhone}</Text>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <IdcardOutlined style={{ fontSize: 16, color: '#64748b' }} />
                <div>
                  <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>Mã nhân viên (User ID)</Text>
                  <Text code style={{ fontSize: 12 }}>{meData?.id || authUser?.userId || 'N/A'}</Text>
                </div>
              </div>
            </div>

            <Divider style={{ margin: '20px 0 12px 0' }} />
            <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b', marginBottom: 8 }}>
              Quyền hạn ca trực
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              <Tag icon={<ShopOutlined />} color="cyan">Bán hàng POS</Tag>
              <Tag icon={<ShoppingCartOutlined />} color="geekblue">Đóng gói & In tem A6</Tag>
              <Tag icon={<InboxOutlined />} color="orange">Kiểm kho & Nhập hàng</Tag>
            </div>
          </Card>
        </Col>

        {/* Right Column: Change Password Card */}
        <Col xs={24} lg={14}>
          <Card
            title={
              <Space>
                <LockOutlined style={{ color: '#0284c7' }} />
                <span>Đổi Mật Khẩu Đăng Nhập Ca Trực</span>
              </Space>
            }
            style={{ borderRadius: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.04)' }}
          >
            <Alert
              message="Quy định an toàn mật khẩu nhân viên"
              description="Mật khẩu phải có tối thiểu 8 ký tự, gồm ít nhất 1 chữ hoa, 1 chữ thường, 1 chữ số và 1 ký tự đặc biệt. Đảm bảo bàn giao ca đăng xuất sạch sẽ."
              type="info"
              showIcon
              icon={<CheckCircleOutlined />}
              style={{ marginBottom: 20 }}
            />

            <Form
              form={form}
              layout="vertical"
              onFinish={handleChangePassword}
              style={{ maxWidth: 540 }}
            >
              <Form.Item
                name="currentPassword"
                label="Mật khẩu hiện tại"
                rules={[{ required: true, message: 'Vui lòng nhập mật khẩu hiện tại' }]}
              >
                <Input.Password
                  prefix={<LockOutlined style={{ color: '#94a3b8' }} />}
                  placeholder="Nhập mật khẩu đang sử dụng"
                  size="large"
                />
              </Form.Item>

              <Form.Item
                name="newPassword"
                label="Mật khẩu mới"
                rules={[
                  { required: true, message: 'Vui lòng nhập mật khẩu mới' },
                  { min: 8, message: 'Mật khẩu phải có tối thiểu 8 ký tự' },
                  { pattern: /[A-Z]/, message: 'Mật khẩu phải chứa ít nhất 1 chữ in hoa' },
                  { pattern: /[a-z]/, message: 'Mật khẩu phải chứa ít nhất 1 chữ in thường' },
                  { pattern: /[0-9]/, message: 'Mật khẩu phải chứa ít nhất 1 chữ số' },
                  { pattern: /[^a-zA-Z0-9]/, message: 'Mật khẩu phải chứa ít nhất 1 ký tự đặc biệt' },
                ]}
                hasFeedback
              >
                <Input.Password
                  prefix={<LockOutlined style={{ color: '#94a3b8' }} />}
                  placeholder="Nhập mật khẩu mới an toàn"
                  size="large"
                />
              </Form.Item>

              <Form.Item
                name="confirmPassword"
                label="Xác nhận mật khẩu mới"
                dependencies={['newPassword']}
                hasFeedback
                rules={[
                  { required: true, message: 'Vui lòng xác nhận mật khẩu mới' },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue('newPassword') === value) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error('Mật khẩu xác nhận không khớp với mật khẩu mới!'));
                    },
                  }),
                ]}
              >
                <Input.Password
                  prefix={<LockOutlined style={{ color: '#94a3b8' }} />}
                  placeholder="Nhập lại mật khẩu mới"
                  size="large"
                />
              </Form.Item>

              <Form.Item style={{ marginTop: 24, marginBottom: 0 }}>
                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<LockOutlined />}
                  size="large"
                  loading={isChangingPassword}
                  style={{ background: '#0284c7', borderColor: '#0284c7', minWidth: 160 }}
                >
                  Cập nhật mật khẩu
                </Button>
              </Form.Item>
            </Form>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default StaffProfilePage;
