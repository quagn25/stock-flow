import React, { useState } from 'react';
import { Form, Input, Button, Alert } from 'antd';
import { useResetPasswordMutation } from '../../features/auth/authApi';
import { Link, useSearchParams } from 'react-router-dom';
import AuthLayout from '../../layouts/AuthLayout';
import type { ResetPasswordRequest } from '../../features/auth/types';

export const ResetPassword: React.FC = () => {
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
            <Button type="primary" block>Yêu cầu liên kết mới</Button>
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <div className="auth-form">
        <h2 className="auth-title">Thiết lập lại mật khẩu</h2>
        <p className="auth-subtitle">
          Bảo mật tài khoản <strong>{email}</strong> với mật khẩu mới.
        </p>

        {isSuccess ? (
          <div style={{ textAlign: 'center' }}>
            <Alert
              message="Thành công"
              description="Mật khẩu của bạn đã được cập nhật thành công."
              type="success"
              style={{ borderRadius: '4px', marginBottom: '24px', textAlign: 'left', backgroundColor: 'var(--color-bg-light)' }}
            />
            <Link to="/login">
              <Button type="primary" block>Truy cập ứng dụng</Button>
            </Link>
          </div>
        ) : (
          <>
            {errorMsg && <Alert message={errorMsg} type="error" showIcon style={{ marginBottom: 24, borderRadius: '4px' }} />}
            <Form
              name="reset_password_form"
              layout="vertical"
              onFinish={onFinish}
              requiredMark={false}
              size="large"
            >
              <Form.Item
                label={<div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}><span style={{ fontWeight: 500, fontSize: '13px', color: 'var(--color-text-main)' }}>Mật khẩu mới</span><span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Tối thiểu 8 ký tự</span></div>}
                name="newPassword"
                rules={[
                  { required: true, message: 'Vui lòng nhập mật khẩu mới!' },
                  { min: 6, message: 'Mật khẩu phải có ít nhất 6 ký tự!' },
                ]}
              >
                <Input.Password placeholder="••••••••" />
              </Form.Item>

              <Form.Item
                label={<span style={{ fontWeight: 500, fontSize: '13px', color: 'var(--color-text-main)' }}>Xác nhận mật khẩu mới</span>}
                name="confirmPassword"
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

               <Form.Item style={{ marginTop: '32px' }}>
                <Button type="primary" htmlType="submit" loading={isLoading} block>
                  Lưu mật khẩu mới
                </Button>
              </Form.Item>
            </Form>
          </>
        )}
      </div>
    </AuthLayout>
  );
};

export default ResetPassword;
