import React, { useState } from 'react';
import { Form, Input, Button, Alert, Checkbox } from 'antd';
import { GoogleLogin, type CredentialResponse } from '@react-oauth/google';
import { useLoginMutation, useGoogleLoginMutation } from '../authApi';
import { useAppDispatch } from '../../../store/hooks';
import { setCredentials } from '../authSlice';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import type { LoginRequest } from '../types';
import { ArrowRightOutlined, MailOutlined, LockOutlined, InfoCircleOutlined } from '@ant-design/icons';
import AuthLayout from '../../../layouts/AuthLayout';
import { STOREFRONT_COLORS } from '../../../components/storefront/tokens';
import { useTheme } from '../../../context/ThemeContext';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';

export const LoginPage: React.FC = () => {
  useDocumentTitle('Đăng Nhập Tài Khoản');
  const [form] = Form.useForm();
  const [login, { isLoading }] = useLoginMutation();
  const [googleLogin, { isLoading: isGoogleLoading }] = useGoogleLoginMutation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { isDark } = useTheme();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Điều hướng thông minh sau khi đăng nhập thành công
  const handleRedirectAfterLogin = (roles: string[]) => {
    const locationState = location.state as { from?: string | { pathname?: string; search?: string }; reason?: string } | null;
    const fromLocation = locationState?.from;
    const rawFrom =
      typeof fromLocation === 'string'
        ? fromLocation
        : fromLocation?.pathname
        ? `${fromLocation.pathname}${fromLocation.search || ''}`
        : undefined;

    const isSafeRelativePath =
      !!rawFrom &&
      rawFrom.startsWith('/') &&
      !rawFrom.startsWith('//') &&
      !rawFrom.includes('\\');

    const pathnameOnly = rawFrom ? rawFrom.split('?')[0].split('#')[0] : '';
    const isAuthOrErrorPage = ['/login', '/register', '/forgot-password', '/reset-password', '/403'].includes(pathnameOnly);
    const isRoleAllowed =
      (!pathnameOnly.startsWith('/admin') || roles.includes('Admin')) &&
      (!pathnameOnly.startsWith('/staff') || roles.includes('Staff') || roles.includes('Admin'));

    // Nếu người dùng trước đó bị chặn khi truy cập một route nội bộ hợp lệ và đủ quyền
    if (isSafeRelativePath && !isAuthOrErrorPage && isRoleAllowed) {
      navigate(rawFrom!, { replace: true });
      return;
    }

    // Mặc định phân luồng theo vai trò người dùng
    if (roles.includes('Admin')) {
      navigate('/admin', { replace: true });
    } else if (roles.includes('Staff')) {
      navigate('/staff', { replace: true });
    } else {
      navigate('/', { replace: true });
    }
  };

  const onFinish = async (values: LoginRequest) => {
    try {
      setErrorMsg(null);
      const result = await login(values).unwrap();
      dispatch(setCredentials(result));
      handleRedirectAfterLogin(result.roles || []);
    } catch (err) {
      const error = err as { data?: { description?: string; message?: string } };
      if (error?.data?.description) {
        setErrorMsg(error.data.description);
      } else if (error?.data?.message) {
        setErrorMsg(error.data.message);
      } else {
        setErrorMsg('Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.');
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
      const rememberMe = form.getFieldValue('rememberMe') ?? false;
      const result = await googleLogin({
        idToken: credentialResponse.credential,
        rememberMe,
      }).unwrap();
      dispatch(setCredentials(result));
      handleRedirectAfterLogin(result.roles || []);
    } catch (err) {
      const error = err as { data?: { description?: string; message?: string } };
      if (error?.data?.description) {
        setErrorMsg(error.data.description);
      } else if (error?.data?.message) {
        setErrorMsg(error.data.message);
      } else {
        setErrorMsg('Đăng nhập bằng Google thất bại. Vui lòng thử lại.');
      }
    }
  };

  const redirectReason = (location.state as { reason?: string } | null)?.reason;

  return (
    <AuthLayout
      titlePrefix="Đăng nhập"
      serifSuffix="tài khoản"
      subtitle="Đăng nhập để theo dõi đơn hàng và tận hưởng ưu đãi dành riêng cho bạn."
      heroQuote="Mua sắm nhanh gọn, quản lý rõ ràng."
      heroSubtitle="Đăng nhập để mua sắm thực phẩm thiết yếu, theo dõi đơn hàng và sử dụng mã ưu đãi tại StockFlow."
      heroImage="https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80"
    >
      {redirectReason === 'checkout' && (
        <Alert
          message="Vui lòng đăng nhập tài khoản để tiến hành đặt hàng."
          type="info"
          showIcon
          icon={<InfoCircleOutlined />}
          style={{
            marginBottom: 20,
            borderRadius: 10,
            border: '1px solid #bfdbfe',
            backgroundColor: isDark ? '#172554' : '#eff6ff',
          }}
        />
      )}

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
        form={form}
        name="login_form"
        layout="vertical"
        onFinish={onFinish}
        requiredMark={false}
        size="large"
      >
        <Form.Item
          label={
            <span style={{ fontWeight: 700, fontSize: 11.5, color: isDark ? '#cbd5e1' : '#444444', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Email hoặc Số điện thoại
            </span>
          }
          name="email"
          rules={[{ required: true, message: 'Vui lòng nhập email hoặc số điện thoại!' }]}
          style={{ marginBottom: 18 }}
        >
          <Input
            placeholder="admin@stockflow.vn hoặc 0912..."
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
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
              <span style={{ fontWeight: 700, fontSize: 11.5, color: isDark ? '#cbd5e1' : '#444444', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Mật khẩu
              </span>
              <Link
                to="/forgot-password"
                style={{
                  color: STOREFRONT_COLORS.primary,
                  fontSize: 12,
                  fontWeight: 600,
                  textDecoration: 'none',
                }}
              >
                Quên mật khẩu?
              </Link>
            </div>
          }
          name="password"
          rules={[{ required: true, message: 'Vui lòng nhập mật khẩu!' }]}
          style={{ marginBottom: 14 }}
        >
          <Input.Password
            placeholder="••••••••••••"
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

        <Form.Item name="rememberMe" valuePropName="checked" style={{ marginBottom: 22 }}>
          <Checkbox style={{ color: isDark ? '#94a3b8' : '#555555', fontSize: 13, fontWeight: 500 }}>
            Ghi nhớ đăng nhập trên thiết bị này (30 ngày)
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
              transition: 'background-color 0.2s ease',
            }}
          >
            ĐĂNG NHẬP NGAY <ArrowRightOutlined />
          </Button>
        </Form.Item>

        {/* Divider */}
        <div style={{ display: 'flex', alignItems: 'center', margin: '20px 0', gap: 12 }}>
          <div style={{ flex: 1, height: 1, backgroundColor: isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight }} />
          <span style={{ fontSize: 11, color: isDark ? '#64748b' : '#9ca3af', fontWeight: 800, letterSpacing: '0.06em' }}>
            HOẶC TIẾP TỤC VỚI
          </span>
          <div style={{ flex: 1, height: 1, backgroundColor: isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight }} />
        </div>

        {/* Google OAuth Login */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => {
              setErrorMsg('Đăng nhập Google thất bại hoặc bạn đã đóng cửa sổ đăng nhập.');
            }}
            theme={isDark ? 'filled_black' : 'outline'}
            size="large"
            width="380"
            text="signin_with"
            shape="pill"
          />
        </div>

        {/* Link to Register */}
        <div
          style={{
            textAlign: 'center',
            fontSize: 13.5,
            color: isDark ? '#94a3b8' : '#666666',
            paddingTop: 18,
            borderTop: `1px solid ${isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight}`,
          }}
        >
          Bạn chưa có tài khoản?{' '}
          <Link to="/register" style={{ color: STOREFRONT_COLORS.primary, fontWeight: 800, textDecoration: 'none' }}>
            Đăng ký ngay
          </Link>
        </div>
      </Form>
    </AuthLayout>
  );
};

export default LoginPage;
