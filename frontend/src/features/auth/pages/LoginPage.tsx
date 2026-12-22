import React, { useState } from 'react';
import { Form, Input, Button, Alert, Checkbox, message } from 'antd';
import { useLoginMutation } from '../authApi';
import { useAppDispatch } from '../../../store/hooks';
import { setCredentials } from '../authSlice';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import type { LoginRequest } from '../types';
import { MailOutlined, LockOutlined, InfoCircleOutlined } from '@ant-design/icons';
import AuthLayout from '../../../layouts/AuthLayout';
import { STOREFRONT_COLORS } from '../../../components/storefront/tokens';
import { useTheme } from '../../../context/ThemeContext';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';

export const LoginPage: React.FC = () => {
  useDocumentTitle('Đăng Nhập Tài Khoản');
  const [form] = Form.useForm();
  const [login, { isLoading }] = useLoginMutation();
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

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <label
            htmlFor="login_form_password"
            style={{ fontWeight: 700, fontSize: 11.5, color: isDark ? '#cbd5e1' : '#444444', textTransform: 'uppercase', letterSpacing: '0.04em' }}
          >
            Mật khẩu
          </label>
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

        <Form.Item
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
            Ghi nhớ đăng nhập
          </Checkbox>
        </Form.Item>

        <Form.Item style={{ marginBottom: 16 }}>
          <Button
            type="primary"
            htmlType="submit"
            loading={isLoading}
            block
            style={{
              width: '100%',
              height: 46,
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
              boxShadow: '0 4px 14px rgba(13, 148, 104, 0.22)',
              transition: 'background-color 0.2s ease',
            }}
          >
            ĐĂNG NHẬP NGAY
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

        {/* Google Login (placeholder) */}
        <div style={{ marginBottom: 24 }}>
          <Button
            type="default"
            block
            onClick={() => message.info('Tính năng đăng nhập bằng Google sẽ được bổ sung sau')}
            style={{
              width: '100%',
              height: 46,
              borderRadius: 25,
              borderColor: isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight,
              backgroundColor: isDark ? '#0f172a' : '#ffffff',
              color: isDark ? '#f8fafc' : STOREFRONT_COLORS.textDark,
              fontSize: 14,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.58-5.15 3.58-8.83z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.11A12 12 0 0 0 12 24z" />
              <path fill="#FBBC05" d="M5.27 14.29a7.18 7.18 0 0 1 0-4.58V6.6H1.27a12 12 0 0 0 0 10.8l4-3.11z" />
              <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.6l4 3.11C6.22 6.86 8.87 4.75 12 4.75z" />
            </svg>
            Đăng nhập với Google
          </Button>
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
