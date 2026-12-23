import React, { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Form,
  Input,
  Modal,
  Skeleton,
  Tag,
  Typography,
  message,
} from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import {
  useGetAdminUserByIdQuery,
  useUpdateAdminUserProfileMutation,
} from '../adminUsersApi';
import type { AdminUserDetail } from '../types';

const { Text } = Typography;

const VN_PHONE_REGEX = /^(0[35789])\d{8}$/;

interface EditUserProfileFormValues {
  fullName: string;
  email: string;
  phoneNumber?: string;
}

export interface EditUserProfileModalProps {
  open: boolean;
  userId: string | null;
  onClose: () => void;
  onSuccess?: (updatedUser: AdminUserDetail) => void;
}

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

  if (error && typeof error === 'object' && 'status' in error) {
    const status = (error as { status?: number | string }).status;
    if (status === 409) {
      return 'Email hoặc số điện thoại đã được sử dụng bởi tài khoản khác.';
    }
    if (status === 404) {
      return 'Không tìm thấy người dùng.';
    }
  }

  return 'Không thể cập nhật hồ sơ người dùng. Vui lòng thử lại.';
};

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

export const EditUserProfileModal: React.FC<EditUserProfileModalProps> = ({
  open,
  userId,
  onClose,
  onSuccess,
}) => {
  const [form] = Form.useForm<EditUserProfileFormValues>();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    data: user,
    isLoading,
    isError,
    refetch,
  } = useGetAdminUserByIdQuery(userId ?? '', {
    skip: !open || !userId,
  });

  const [updateProfile, { isLoading: isUpdating }] =
    useUpdateAdminUserProfileMutation();

  useEffect(() => {
    if (open && user) {
      form.setFieldsValue({
        fullName: user.fullName,
        email: user.email,
        phoneNumber: user.phoneNumber ?? '',
      });
    }
  }, [open, user, form]);

  const handleClose = () => {
    if (isUpdating) return;
    setSubmitError(null);
    onClose();
  };

  const handleSubmit = async (values: EditUserProfileFormValues) => {
    if (!user) return;
    setSubmitError(null);

    const trimmedName = values.fullName.trim();
    const trimmedPhone = values.phoneNumber?.trim() || null;
    const trimmedEmail = values.email.trim();
    const emailChanged =
      trimmedEmail.toLowerCase() !== user.email.toLowerCase();

    try {
      const updated = await updateProfile({
        id: user.id,
        body: {
          fullName: trimmedName,
          phoneNumber: trimmedPhone,
          ...(emailChanged ? { email: trimmedEmail } : {}),
        },
      }).unwrap();

      message.success('Cập nhật hồ sơ người dùng thành công!');
      setSubmitError(null);
      onSuccess?.(updated);
      onClose();
    } catch (error) {
      // Keep form inputs intact on error so admin can edit & retry
      setSubmitError(getApiErrorMessage(error));
    }
  };

  return (
    <Modal
      title="Chỉnh sửa hồ sơ người dùng"
      open={open}
      onCancel={handleClose}
      onOk={() => form.submit()}
      okText="Lưu thay đổi"
      cancelText="Hủy"
      okButtonProps={{ disabled: !user || isLoading || isError }}
      confirmLoading={isUpdating}
      destroyOnHidden
      mask={{ closable: !isUpdating }}
    >
      {isLoading ? (
        <Skeleton active paragraph={{ rows: 5 }} />
      ) : isError ? (
        <Alert
          type="error"
          showIcon
          title="Không thể tải thông tin người dùng"
          description="Vui lòng thử tải lại trước khi chỉnh sửa."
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
          <div
            style={{
              marginBottom: 16,
              padding: 12,
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div>
              <Text type="secondary">ID: </Text>
              <Text code>{user.id}</Text>
            </div>
            <div>
              <Text type="secondary">Email: </Text>
              <Text strong>{user.email}</Text>
            </div>
            <div>
              <Text type="secondary">Vai trò: </Text>
              <Tag color={getRoleColor(user.role)}>{user.role}</Tag>
            </div>
          </div>

          {submitError ? (
            <Alert
              type="error"
              showIcon
              title={submitError}
              style={{ marginBottom: 16 }}
            />
          ) : null}

          <Form<EditUserProfileFormValues>
            form={form}
            layout="vertical"
            onFinish={handleSubmit}
            autoComplete="off"
          >
            <Form.Item
              name="fullName"
              label="Họ tên"
              rules={[
                {
                  validator: (_rule, value: string | undefined) => {
                    const trimmed = (value ?? '').trim();
                    if (!trimmed) {
                      return Promise.reject(
                        new Error('Họ tên không được để trống.')
                      );
                    }
                    if (trimmed.length > 100) {
                      return Promise.reject(
                        new Error('Họ tên tối đa 100 ký tự.')
                      );
                    }
                    return Promise.resolve();
                  },
                },
              ]}
            >
              <Input placeholder="Nhập họ tên người dùng" />
            </Form.Item>

            <Form.Item
              name="email"
              label="Email"
              extra="Đổi email sẽ thu hồi phiên đăng nhập hiện tại của người dùng."
              rules={[
                { required: true, message: 'Email không được để trống.' },
                { type: 'email', message: 'Email không hợp lệ.' },
                { max: 256, message: 'Email tối đa 256 ký tự.' },
              ]}
            >
              <Input placeholder="Nhập email người dùng" />
            </Form.Item>

            <Form.Item
              name="phoneNumber"
              label="Số điện thoại"
              rules={[
                {
                  validator: (_rule, value: string | undefined) => {
                    const trimmed = (value ?? '').trim();
                    if (!trimmed || VN_PHONE_REGEX.test(trimmed)) {
                      return Promise.resolve();
                    }
                    return Promise.reject(
                      new Error(
                        'Số điện thoại không hợp lệ (định dạng Việt Nam).'
                      )
                    );
                  },
                },
              ]}
            >
              <Input placeholder="Ví dụ: 0912345678 (tùy chọn)" />
            </Form.Item>
          </Form>
        </>
      ) : null}
    </Modal>
  );
};

export default EditUserProfileModal;
