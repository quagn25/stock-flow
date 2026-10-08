import React, { useEffect } from 'react';
import { Form, Input, Button, Card, message } from 'antd';
import { useGetMyProfileQuery, useUpdateMyProfileMutation } from '../customerApi';
import type { UpdateCustomerProfileRequest } from '../types';

const ProfileForm: React.FC = () => {
  const [form] = Form.useForm();
  
  const { data: profile, isLoading: isFetching } = useGetMyProfileQuery();
  const [updateProfile, { isLoading: isUpdating }] = useUpdateMyProfileMutation();

  useEffect(() => {
    if (profile) {
      form.setFieldsValue({
        fullName: profile.fullName,
        phoneNumber: profile.phoneNumber,
      });
    }
  }, [profile, form]);

  const onFinish = async (values: UpdateCustomerProfileRequest) => {
    try {
      await updateProfile(values).unwrap();
      message.success('Cập nhật hồ sơ thành công');
    } catch (error) {
      const err = error as { data?: { message?: string } };
      message.error(err?.data?.message || 'Cập nhật thất bại');
    }
  };

  return (
    <Card title="Hồ sơ của tôi" bordered={false} loading={isFetching}>
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        style={{ maxWidth: 600 }}
      >
        <Form.Item
          name="fullName"
          label="Họ và Tên"
          rules={[{ required: true, message: 'Vui lòng nhập họ tên' }]}
        >
          <Input placeholder="Nhập họ và tên" />
        </Form.Item>

        <Form.Item
          name="phoneNumber"
          label="Số điện thoại"
          rules={[
            { required: true, message: 'Vui lòng nhập số điện thoại' },
            { pattern: /^[0-9]+$/, message: 'Số điện thoại không hợp lệ' }
          ]}
        >
          <Input placeholder="Nhập số điện thoại" />
        </Form.Item>

        <Form.Item label="Email">
          <Input value={profile?.email} disabled />
        </Form.Item>

        <Form.Item label="Mã khách hàng">
          <Input value={profile?.customerCode} disabled />
        </Form.Item>

        <Form.Item>
          <Button type="primary" htmlType="submit" loading={isUpdating}>
            Lưu thay đổi
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
};

export default ProfileForm;
