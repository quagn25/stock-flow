import React, { useState } from 'react';
import { Form, Input, Button, Alert, Checkbox } from 'antd';
import { GoogleLogin, type CredentialResponse } from '@react-oauth/google';
import { useRegisterMutation, useGoogleLoginMutation } from '../authApi';
import { useAppDispatch } from '../../../store/hooks';
import { setCredentials } from '../authSlice';
import { useNavigate, Link } from 'react-router-dom';
import type { RegisterRequest } from '../types';
import { UserOutlined, ArrowRightOutlined, MailOutlined, PhoneOutlined, LockOutlined } from '@ant-design/icons';
import AuthLayout from '../../../layouts/AuthLayout';
import { STOREFRONT_COLORS } from '../../../components/storefront/tokens';
import { useTheme } from '../../../context/ThemeContext';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';

export const RegisterPage: React.FC = () => {
  useDocumentTitle('Đăng Ký Hội Viên');
  const [register, { isLoading }] = useRegisterMutation();
  const [googleLogin, { isLoading: isGoogleLoading }] = useGoogleLoginMutation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const onFinish = async (values: RegisterRequest) => {
    try {
      setErrorMsg(null);
      await register({
        ...values,
        acceptTerms: true,
      }).unwrap();
      navigate('/login');
    } catch (err) {
      const error = err as { data?: { description?: string; message?: string } };
      if (error?.data?.description) {
        setErrorMsg(error.data.description);
      } else if (error?.data?.message) {
        setErrorMsg(error.data.message);
      } else {
        setErrorMsg('Đăng ký thất bại. Vui lòng kiểm tra lại thông tin.');
      }
    }
  };

  const handleGoogleSuccess = async (credentialResponse: CredentialResponse) => {
    if (!credentialResponse.credential) {
      setErrorMsg('Không nhận được mã xác thực từ Google.');
      return;
    }
    try {
      setErrorMsg(null);
      const result = await googleLogin({
        idToken: credentialResponse.credential,
        rememberMe: true,
      }).unwrap();
      dispatch(setCredentials(result));
      navigate('/');
    } catch (err) {
      const error = err as { data?: { description?: string; message?: string } };
      if (error?.data?.description) {
        setErrorMsg(error.data.description);
      } else if (error?.data?.message) {
        setErrorMsg(error.data.message);
      } else {
        setErrorMsg('Đăng ký bằng Google thất bại. Vui lòng thử lại.');
      }
    }
  };

  return (
    <AuthLayout
      titlePrefix="Tạo tài khoản"
      serifSuffix="thành viên"
      subtitle="Đăng ký ngay để nhận ưu đãi chào mừng và trải nghiệm mua sắm trực tuyến tiện lợi."
      heroQuote="Tạo tài khoản siêu thị mini StockFlow."
      heroSubtitle="Lưu sẵn địa chỉ giao hàng, xem lại lịch sử đơn và đặt mua lại nhu yếu phẩm chỉ trong vài giây."
      heroImage="https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80"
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
        name="register_form"
        layout="vertical"
        onFinish={onFinish}
        requiredMark={false}
        size="large"
      >
        <Form.Item
          label={
            <span style={{ fontWeight: 700, fontSize: 11.5, color: isDark ? '#cbd5e1' : '#444444', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Họ và tên
            </span>
          }
          name="fullName"
          rules={[{ required: true, message: 'Vui lòng nhập họ tên của bạn!' }]}
          style={{ marginBottom: 16 }}
        >
          <Input
            placeholder="Nguyễn Văn A"
            prefix={<UserOutlined style={{ color: STOREFRONT_COLORS.textMuted, marginRight: 6 }} />}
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
              Địa chỉ Email
            </span>
          }
          name="email"
          rules={[
            { required: true, message: 'Vui lòng nhập email!' },
            { type: 'email', message: 'Địa chỉ email không đúng định dạng!' },
          ]}
          style={{ marginBottom: 16 }}
        >
          <Input
            placeholder="ban@example.com"
            prefix={<MailOutlined style={{ color: STOREFRONT_COLORS.textMuted, marginRight: 6 }} />}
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
              Số điện thoại (tùy chọn)
            </span>
          }
          name="phoneNumber"
          rules={[
            {
              pattern: /^(03|05|07|08|09)\d{8}$/,
              message: 'Số điện thoại Việt Nam gồm 10 số, bắt đầu bằng 03, 05, 07, 08, 09!',
            },
          ]}
          style={{ marginBottom: 16 }}
        >
          <Input
            placeholder="0912 345 678"
            prefix={<PhoneOutlined style={{ color: STOREFRONT_COLORS.textMuted, marginRight: 6 }} />}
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
              Mật khẩu
            </span>
          }
          name="password"
          rules={[
            { required: true, message: 'Vui lòng nhập mật khẩu!' },
            { min: 8, message: 'Mật khẩu phải có ít nhất 8 ký tự!' },
            {
              pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z\d]).+$/,
              message: 'Mật khẩu cần gồm chữ hoa, chữ thường, số và ký tự đặc biệt!',
            },
          ]}
          style={{ marginBottom: 16 }}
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
              Xác nhận mật khẩu
            </span>
          }
          name="confirmPassword"
          dependencies={['password']}
          rules={[
            { required: true, message: 'Vui lòng xác nhận mật khẩu!' },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue('password') === value) {
                  return Promise.resolve();
                }
                return Promise.reject(new Error('Hai mật khẩu không trùng khớp!'));
              },
            }),
          ]}
          style={{ marginBottom: 20 }}
        >
          <Input.Password
            placeholder="Nhập lại mật khẩu"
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
          name="agreement"
          valuePropName="checked"
          rules={[
            {
              validator: (_, value) =>
                value ? Promise.resolve() : Promise.reject(new Error('Vui lòng đồng ý với điều khoản sử dụng')),
            },
          ]}
          style={{ marginBottom: 22 }}
        >
          <Checkbox style={{ color: isDark ? '#94a3b8' : '#555555', fontSize: 12.5, fontWeight: 500 }}>
            Tôi đồng ý với{' '}
            <span style={{ color: STOREFRONT_COLORS.primary, fontWeight: 700 }}>Điều khoản dịch vụ</span> &{' '}
            <span style={{ color: STOREFRONT_COLORS.primary, fontWeight: 700 }}>Chính sách bảo mật</span> của StockFlow.
          </Checkbox>
        </Form.Item>

        <Form.Item style={{ marginBottom: 16 }}>
          <Button
            type="primary"
            htmlType="submit"
            loading={isLoading || isGoogleLoading}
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
            TẠO TÀI KHOẢN NGAY <ArrowRightOutlined />
          </Button>
        </Form.Item>

        {/* Divider */}
        <div style={{ display: 'flex', alignItems: 'center', margin: '20px 0', gap: 12 }}>
          <div style={{ flex: 1, height: 1, backgroundColor: isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight }} />
          <span style={{ fontSize: 11, color: isDark ? '#64748b' : '#9ca3af', fontWeight: 800, letterSpacing: '0.06em' }}>
            HOẶC ĐĂNG KÝ VỚI
          </span>
          <div style={{ flex: 1, height: 1, backgroundColor: isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight }} />
        </div>

        {/* Google OAuth Login */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => {
              setErrorMsg('Đăng ký Google thất bại hoặc bạn đã đóng cửa sổ.');
            }}
            theme={isDark ? 'filled_black' : 'outline'}
            size="large"
            width="380"
            text="signup_with"
            shape="pill"
          />
        </div>

        {/* Link to Login */}
        <div
          style={{
            textAlign: 'center',
            fontSize: 13.5,
            color: isDark ? '#94a3b8' : '#666666',
            paddingTop: 18,
            borderTop: `1px solid ${isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight}`,
          }}
        >
          Đã có tài khoản thành viên?{' '}
          <Link to="/login" style={{ color: STOREFRONT_COLORS.primary, fontWeight: 800, textDecoration: 'none' }}>
            Đăng nhập ngay
          </Link>
        </div>
      </Form>
    </AuthLayout>
  );
};

export default RegisterPage;
