import React, { useState } from 'react';
import { Form, Input, Button, Alert } from 'antd';
import { useResetPasswordMutation } from '../authApi';
import { Link, useSearchParams } from 'react-router-dom';
import AuthLayout from '../../../layouts/AuthLayout';
import type { ResetPasswordRequest } from '../types';

export const ResetPasswordPage: React.FC = () => {
  const [resetPassword, { isLoading, isSuccess }] = useResetPasswordMutation();
  const [searchParams] = useSearchParams();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const token = searchParams.get('token');
  const email = searchParams.get('email');

  const onFinish = async (values: { newPassword: string; confirmPassword: string }) => {
    if (!token || !email) {
      setErrorMsg('Liên kết khôi phục không hợp lệ hoặc đã hết hạn.');
      return;
    }

    const payload: ResetPasswordRequest = {
      email,
      token,
      newPassword: values.newPassword,
      confirmPassword: values.confirmPassword,
    };

    try {
      setErrorMsg(null);
      await resetPassword(payload).unwrap();
    } catch (error) {
      const err = error as { data?: { message?: string } };
      if (err.data && err.data.message) {
        setErrorMsg(err.data.message);
      } else {
        setErrorMsg('Đặt lại mật khẩu thất bại. Vui lòng thử lại.');
      }
    }
  };

  if (!token || !email) {
    return (
      <AuthLayout>
        <div className="auth-form" style={{ textAlign: 'center' }}>
          <h2 className="auth-title">Liên kết hỏng</h2>
          <p className="auth-subtitle">
            Đường dẫn đặt lại mật khẩu này không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu lại.
          </p>
          <Link to="/forgot-password">
            <Button type="primary">Quay lại Quên mật khẩu</Button>
          </Link>
        </div>
      </AuthLayout>
    );
  }

  if (isSuccess) {
    return (
      <AuthLayout>
        <div className="auth-form" style={{ textAlign: 'center' }}>
          <h2 className="auth-title">Đặt lại mật khẩu thành công!</h2>
          <p className="auth-subtitle">Mật khẩu mới của bạn đã được thiết lập thành công.</p>
          <Link to="/login">
            <Button type="primary" block>
              Đăng nhập ngay
            </Button>
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <div className="auth-form">
        <h2 className="auth-title">Đặt lại mật khẩu</h2>
        <p className="auth-subtitle">Nhập mật khẩu mới cho tài khoản của bạn</p>

        {errorMsg && (
          <Alert message={errorMsg} type="error" showIcon style={{ marginBottom: 16 }} />
        )}

        <Form
          name="reset_password_form"
          layout="vertical"
          onFinish={onFinish}
          requiredMark={false}
          size="large"
        >
          <Form.Item
            name="newPassword"
            label="Mật khẩu mới"
            rules={[
              { required: true, message: 'Vui lòng nhập mật khẩu mới!' },
              { min: 6, message: 'Mật khẩu phải dài ít nhất 6 ký tự!' },
            ]}
          >
            <Input.Password placeholder="••••••••" />
          </Form.Item>

          <Form.Item
            name="confirmPassword"
            label="Xác nhận mật khẩu"
            dependencies={['newPassword']}
            rules={[
              { required: true, message: 'Vui lòng xác nhận mật khẩu mới!' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('newPassword') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('Hai mật khẩu không khớp!'));
                },
              }),
            ]}
          >
            <Input.Password placeholder="••••••••" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={isLoading} block>
              Đặt lại mật khẩu
            </Button>
          </Form.Item>
        </Form>
      </div>
    </AuthLayout>
  );
};

export default ResetPasswordPage;
