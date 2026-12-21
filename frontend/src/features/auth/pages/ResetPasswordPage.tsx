import React, { useState } from 'react';
import { Form, Input, Button, Alert } from 'antd';
import { useResetPasswordMutation } from '../authApi';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRightOutlined, LockOutlined, CheckCircleFilled, WarningFilled } from '@ant-design/icons';
import AuthLayout from '../../../layouts/AuthLayout';
import type { ResetPasswordRequest } from '../types';
import { STOREFRONT_COLORS } from '../../../components/storefront/tokens';
import { useTheme } from '../../../context/ThemeContext';

export const ResetPasswordPage: React.FC = () => {
  const [resetPassword, { isLoading, isSuccess }] = useResetPasswordMutation();
  const [searchParams] = useSearchParams();
  const { isDark } = useTheme();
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
      <AuthLayout
        titlePrefix="Liên kết"
        serifSuffix="không hợp lệ"
        subtitle="Đường dẫn đặt lại mật khẩu đã hết hạn hoặc không chính xác."
      >
        <div style={{ textAlign: 'center', padding: '16px 0' }}>
          <div
            style={{
              width: 68,
              height: 68,
              backgroundColor: '#fef2f2',
              color: '#dc2626',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 20px',
              fontSize: 34,
            }}
          >
            <WarningFilled />
          </div>
          <p style={{ color: isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted, fontSize: 14, margin: '0 0 28px' }}>
            Vui lòng thực hiện lại yêu cầu khôi phục mật khẩu để nhận đường dẫn mới.
          </p>
          <Link to="/forgot-password" style={{ textDecoration: 'none' }}>
            <Button
              type="primary"
              block
              style={{
                height: 48,
                borderRadius: 25,
                backgroundColor: STOREFRONT_COLORS.primary,
                borderColor: STOREFRONT_COLORS.primary,
                color: '#ffffff',
                fontSize: 14,
                fontWeight: 800,
                textTransform: 'uppercase',
              }}
            >
              Yêu cầu liên kết mới
            </Button>
          </Link>
        </div>
      </AuthLayout>
    );
  }

  if (isSuccess) {
    return (
      <AuthLayout
        titlePrefix="Cập nhật"
        serifSuffix="thành công!"
        subtitle="Mật khẩu mới của bạn đã được thiết lập thành công."
      >
        <div style={{ textAlign: 'center', padding: '16px 0' }}>
          <div
            style={{
              width: 68,
              height: 68,
              backgroundColor: '#ecfdf5',
              color: STOREFRONT_COLORS.secondary,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 20px',
              fontSize: 34,
            }}
          >
            <CheckCircleFilled />
          </div>
          <p style={{ color: isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted, fontSize: 14, margin: '0 0 28px' }}>
            Bây giờ bạn có thể đăng nhập vào tài khoản StockFlow bằng mật khẩu mới.
          </p>
          <Link to="/login" style={{ textDecoration: 'none' }}>
            <Button
              type="primary"
              block
              style={{
                height: 48,
                borderRadius: 25,
                backgroundColor: STOREFRONT_COLORS.primary,
                borderColor: STOREFRONT_COLORS.primary,
                color: '#ffffff',
                fontSize: 14,
                fontWeight: 800,
                textTransform: 'uppercase',
              }}
            >
              Đăng nhập ngay
            </Button>
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      titlePrefix="Thiết lập"
      serifSuffix="mật khẩu mới"
      subtitle="Nhập mật khẩu mới an toàn cho tài khoản của bạn."
    >
      {errorMsg && (
        <Alert
          message={errorMsg}
          type="error"
          showIcon
          style={{
            marginBottom: 20,
            borderRadius: 10,
            border: '1px solid #fecaca',
            backgroundColor: isDark ? '#450a0a' : '#fef2f2',
          }}
        />
      )}

      <Form
        name="reset_password_form"
        layout="vertical"
        onFinish={onFinish}
        requiredMark={false}
        size="large"
      >
        <Form.Item
          label={
            <span style={{ fontWeight: 700, fontSize: 11.5, color: isDark ? '#cbd5e1' : '#444444', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Mật khẩu mới
            </span>
          }
          name="newPassword"
          rules={[
            { required: true, message: 'Vui lòng nhập mật khẩu mới!' },
            { min: 8, message: 'Mật khẩu phải dài ít nhất 8 ký tự!' },
            {
              pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z\d]).+$/,
              message: 'Mật khẩu cần gồm chữ hoa, chữ thường, số và ký tự đặc biệt!',
            },
          ]}
          style={{ marginBottom: 18 }}
        >
          <Input.Password
            placeholder="Tối thiểu 8 ký tự (hoa, thường, số, ký tự đặc biệt)"
            prefix={<LockOutlined style={{ color: STOREFRONT_COLORS.textMuted, marginRight: 6 }} />}
            style={{
              height: 46,
              borderRadius: 10,
              fontSize: 14,
              borderColor: isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight,
              backgroundColor: isDark ? '#0f172a' : '#ffffff',
              color: isDark ? '#ffffff' : STOREFRONT_COLORS.textDark,
            }}
          />
        </Form.Item>

        <Form.Item
          label={
            <span style={{ fontWeight: 700, fontSize: 11.5, color: isDark ? '#cbd5e1' : '#444444', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Xác nhận mật khẩu mới
            </span>
          }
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
          style={{ marginBottom: 24 }}
        >
          <Input.Password
            placeholder="Nhập lại mật khẩu mới"
            prefix={<LockOutlined style={{ color: STOREFRONT_COLORS.textMuted, marginRight: 6 }} />}
            style={{
              height: 46,
              borderRadius: 10,
              fontSize: 14,
              borderColor: isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight,
              backgroundColor: isDark ? '#0f172a' : '#ffffff',
              color: isDark ? '#ffffff' : STOREFRONT_COLORS.textDark,
            }}
          />
        </Form.Item>

        <Form.Item style={{ marginBottom: 16 }}>
          <Button
            type="primary"
            htmlType="submit"
            loading={isLoading}
            block
            style={{
              height: 48,
              borderRadius: 25,
              backgroundColor: STOREFRONT_COLORS.primary,
              borderColor: STOREFRONT_COLORS.primary,
              color: '#ffffff',
              fontSize: 14,
              fontWeight: 800,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              boxShadow: '0 4px 14px rgba(13, 148, 104, 0.22)',
            }}
          >
            LƯU MẬT KHẨU MỚI <ArrowRightOutlined />
          </Button>
        </Form.Item>
      </Form>
    </AuthLayout>
  );
};

export default ResetPasswordPage;
