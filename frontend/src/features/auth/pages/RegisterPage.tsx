import React, { useState } from 'react';
import { Form, Input, Button, Alert, Checkbox, Row, Col } from 'antd';
import { useRegisterMutation } from '../authApi';
import { GoogleAuthButton } from '../components/GoogleAuthButton';
import { useNavigate, Link } from 'react-router-dom';
import type { RegisterRequest } from '../types';
import { UserOutlined, MailOutlined, PhoneOutlined, LockOutlined } from '@ant-design/icons';
import AuthLayout from '../../../layouts/AuthLayout';
import { STOREFRONT_COLORS } from '../../../components/storefront/tokens';
import { useTheme } from '../../../context/ThemeContext';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';

export const RegisterPage: React.FC = () => {
  useDocumentTitle('Đăng Ký Hội Viên');
  const [register, { isLoading }] = useRegisterMutation();
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const onFinish = async (values: RegisterRequest) => {
    try {
      setErrorMsg(null);
      await register({
        ...values,
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        phoneNumber: values.phoneNumber?.trim() || undefined,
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
            marginBottom: 12,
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
        scrollToFirstError
        size="middle"
      >
        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item
              label={
                <span style={{ fontWeight: 700, fontSize: 11, color: isDark ? '#cbd5e1' : '#444444', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Họ và tên
                </span>
              }
              name="fullName"
              rules={[
                { required: true, message: 'Vui lòng nhập họ và tên!' },
                {
                  validator(_, value) {
                    if (!value) return Promise.resolve();
                    const trimmed = String(value).trim();
                    if (trimmed.length < 2) {
                      return Promise.reject(new Error('Họ và tên phải có ít nhất 2 ký tự!'));
                    }
                    if (trimmed.length > 100) {
                      return Promise.reject(new Error('Họ và tên tối đa 100 ký tự!'));
                    }
                    return Promise.resolve();
                  },
                },
              ]}
              style={{ marginBottom: 12 }}
            >
              <Input
                placeholder="Nguyễn Văn A"
                prefix={<UserOutlined style={{ color: STOREFRONT_COLORS.textMuted, marginRight: 4 }} />}
                style={{
                  height: 40,
                  borderRadius: 10,
                  fontSize: 13.5,
                  borderColor: isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight,
                  backgroundColor: isDark ? '#0f172a' : '#ffffff',
                  color: isDark ? '#ffffff' : STOREFRONT_COLORS.textDark,
                }}
              />
            </Form.Item>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item
              label={
                <span style={{ fontWeight: 700, fontSize: 11, color: isDark ? '#cbd5e1' : '#444444', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Số điện thoại (tùy chọn)
                </span>
              }
              name="phoneNumber"
              rules={[
                {
                  validator(_, value) {
                    if (!value || !String(value).trim()) return Promise.resolve();
                    if (!/^0\d{9}$/.test(String(value).trim())) {
                      return Promise.reject(
                        new Error('Số điện thoại phải gồm đúng 10 chữ số và bắt đầu bằng số 0!')
                      );
                    }
                    return Promise.resolve();
                  },
                },
              ]}
              style={{ marginBottom: 12 }}
            >
              <Input
                placeholder="0912 345 678"
                prefix={<PhoneOutlined style={{ color: STOREFRONT_COLORS.textMuted, marginRight: 4 }} />}
                style={{
                  height: 40,
                  borderRadius: 10,
                  fontSize: 13.5,
                  borderColor: isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight,
                  backgroundColor: isDark ? '#0f172a' : '#ffffff',
                  color: isDark ? '#ffffff' : STOREFRONT_COLORS.textDark,
                }}
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          label={
            <span style={{ fontWeight: 700, fontSize: 11, color: isDark ? '#cbd5e1' : '#444444', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Địa chỉ Email
            </span>
          }
          name="email"
          rules={[
            { required: true, message: 'Vui lòng nhập địa chỉ email!' },
            { type: 'email', message: 'Địa chỉ email không đúng định dạng!' },
          ]}
          style={{ marginBottom: 12 }}
        >
          <Input
            placeholder="ban@example.com"
            prefix={<MailOutlined style={{ color: STOREFRONT_COLORS.textMuted, marginRight: 4 }} />}
            style={{
              height: 40,
              borderRadius: 10,
              fontSize: 13.5,
              borderColor: isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight,
              backgroundColor: isDark ? '#0f172a' : '#ffffff',
              color: isDark ? '#ffffff' : STOREFRONT_COLORS.textDark,
            }}
          />
        </Form.Item>

        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item
              label={
                <span style={{ fontWeight: 700, fontSize: 11, color: isDark ? '#cbd5e1' : '#444444', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Mật khẩu
                </span>
              }
              name="password"
              rules={[
                { required: true, message: 'Vui lòng nhập mật khẩu!' },
                {
                  validator(_, value) {
                    if (!value) return Promise.resolve();
                    const str = String(value);
                    const missing: string[] = [];
                    if (str.length < 8) missing.push('ít nhất 8 ký tự');
                    if (!/[A-Z]/.test(str)) missing.push('chữ hoa');
                    if (!/[a-z]/.test(str)) missing.push('chữ thường');
                    if (!/\d/.test(str)) missing.push('chữ số');
                    if (!/[^a-zA-Z\d]/.test(str)) missing.push('ký tự đặc biệt');
                    if (missing.length > 0) {
                      return Promise.reject(new Error(`Mật khẩu còn thiếu: ${missing.join(', ')}!`));
                    }
                    return Promise.resolve();
                  },
                },
              ]}
              style={{ marginBottom: 12 }}
            >
              <Input.Password
                placeholder="Tối thiểu 8 ký tự"
                prefix={<LockOutlined style={{ color: STOREFRONT_COLORS.textMuted, marginRight: 4 }} />}
                style={{
                  height: 40,
                  borderRadius: 10,
                  fontSize: 13.5,
                  borderColor: isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight,
                  backgroundColor: isDark ? '#0f172a' : '#ffffff',
                  color: isDark ? '#ffffff' : STOREFRONT_COLORS.textDark,
                }}
              />
            </Form.Item>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item
              label={
                <span style={{ fontWeight: 700, fontSize: 11, color: isDark ? '#cbd5e1' : '#444444', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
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
                    return Promise.reject(new Error('Mật khẩu xác nhận chưa khớp'));
                  },
                }),
              ]}
              style={{ marginBottom: 12 }}
            >
              <Input.Password
                placeholder="Nhập lại mật khẩu"
                prefix={<LockOutlined style={{ color: STOREFRONT_COLORS.textMuted, marginRight: 4 }} />}
                style={{
                  height: 40,
                  borderRadius: 10,
                  fontSize: 13.5,
                  borderColor: isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight,
                  backgroundColor: isDark ? '#0f172a' : '#ffffff',
                  color: isDark ? '#ffffff' : STOREFRONT_COLORS.textDark,
                }}
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          name="agreement"
          valuePropName="checked"
          rules={[
            {
              validator: (_, value) =>
                value ? Promise.resolve() : Promise.reject(new Error('Vui lòng đồng ý với điều khoản sử dụng')),
            },
          ]}
          style={{ marginBottom: 14 }}
        >
          <Checkbox style={{ color: isDark ? '#94a3b8' : '#555555', fontSize: 12.5, fontWeight: 500 }}>
            Tôi đồng ý với{' '}
            <span style={{ color: STOREFRONT_COLORS.primary, fontWeight: 700 }}>Điều khoản dịch vụ</span> &{' '}
            <span style={{ color: STOREFRONT_COLORS.primary, fontWeight: 700 }}>Chính sách bảo mật</span> của StockFlow.
          </Checkbox>
        </Form.Item>

        <Form.Item style={{ marginBottom: 12 }}>
          <Button
            type="primary"
            htmlType="submit"
            loading={isLoading}
            block
            style={{
              width: '100%',
              height: 44,
              borderRadius: 25,
              backgroundColor: STOREFRONT_COLORS.primary,
              borderColor: STOREFRONT_COLORS.primary,
              color: '#ffffff',
              fontSize: 13.5,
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
            TẠO TÀI KHOẢN NGAY
          </Button>
        </Form.Item>

        {/* Divider */}
        <div style={{ display: 'flex', alignItems: 'center', margin: '12px 0', gap: 12 }}>
          <div style={{ flex: 1, height: 1, backgroundColor: isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight }} />
          <span style={{ fontSize: 11, color: isDark ? '#64748b' : '#9ca3af', fontWeight: 800, letterSpacing: '0.06em' }}>
            HOẶC ĐĂNG KÝ VỚI
          </span>
          <div style={{ flex: 1, height: 1, backgroundColor: isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight }} />
        </div>

        {/* Google Signup / Login */}
        <div style={{ marginBottom: 14 }}>
          <GoogleAuthButton
            text="signup_with"
            height={44}
            getRememberMe={() => true}
            onSuccess={(roles) => {
              setErrorMsg(null);
              if (roles.includes('Admin')) {
                navigate('/admin', { replace: true });
              } else if (roles.includes('Staff')) {
                navigate('/staff', { replace: true });
              } else {
                navigate('/', { replace: true });
              }
            }}
            onError={(msg) => setErrorMsg(msg)}
          />
        </div>

        {/* Link to Login */}
        <div
          style={{
            textAlign: 'center',
            fontSize: 13,
            color: isDark ? '#94a3b8' : '#666666',
            paddingTop: 12,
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
