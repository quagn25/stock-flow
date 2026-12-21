import React, { useState } from 'react';
import { Form, Input, Button, Alert } from 'antd';
import { useForgotPasswordMutation } from '../authApi';
import { Link } from 'react-router-dom';
import { ArrowRightOutlined, ArrowLeftOutlined, SafetyCertificateFilled, MailOutlined } from '@ant-design/icons';
import AuthLayout from '../../../layouts/AuthLayout';
import { STOREFRONT_COLORS } from '../../../components/storefront/tokens';
import { useTheme } from '../../../context/ThemeContext';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';

export const ForgotPasswordPage: React.FC = () => {
  useDocumentTitle('Quên Mật Khẩu');
  const [forgotPassword, { isLoading, isSuccess }] = useForgotPasswordMutation();
  const { isDark } = useTheme();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const onFinish = async (values: { email: string }) => {
    try {
      setErrorMsg(null);
      await forgotPassword(values).unwrap();
    } catch (error) {
      const err = error as { data?: { description?: string; message?: string } };
      if (err.data && err.data.description) {
        setErrorMsg(err.data.description);
      } else if (err.data && err.data.message) {
        setErrorMsg(err.data.message);
      } else {
        setErrorMsg('Không thể gửi yêu cầu đặt lại mật khẩu. Vui lòng thử lại.');
      }
    }
  };

  return (
    <AuthLayout
      titlePrefix="Khôi phục"
      serifSuffix="mật khẩu"
      subtitle="Đừng lo lắng! Nhập địa chỉ email đăng ký để nhận liên kết thiết lập lại mật khẩu an toàn."
      heroQuote="Bảo mật an toàn, an tâm mua sắm."
      heroSubtitle="Thông tin và tài khoản của quý khách luôn được mã hóa và bảo vệ theo tiêu chuẩn bảo mật hàng đầu."
      heroImage="https://images.unsplash.com/photo-1619566636858-adf3ef46400b?w=800&q=80"
    >
      {isSuccess ? (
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
              boxShadow: '0 8px 20px rgba(108, 160, 39, 0.15)',
            }}
          >
            <SafetyCertificateFilled />
          </div>

          <h3
            style={{
              fontSize: 22,
              fontWeight: 800,
              color: isDark ? '#ffffff' : STOREFRONT_COLORS.textDark,
              margin: '0 0 10px',
            }}
          >
            Kiểm tra hòm thư của bạn
          </h3>
          <p
            style={{
              color: isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted,
              fontSize: 14,
              lineHeight: 1.6,
              margin: '0 0 28px',
            }}
          >
            Chúng tôi đã gửi đường dẫn bảo mật để thiết lập lại mật khẩu vào địa chỉ email của bạn. Vui lòng kiểm tra cả hộp thư Spam nếu không thấy.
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
                letterSpacing: '0.04em',
                boxShadow: '0 4px 14px rgba(13, 148, 104, 0.22)',
              }}
            >
              Quay lại Đăng nhập
            </Button>
          </Link>
        </div>
      ) : (
        <div>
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
            name="forgot_password_form"
            layout="vertical"
            onFinish={onFinish}
            requiredMark={false}
            size="large"
          >
            <Form.Item
              label={
                <span style={{ fontWeight: 700, fontSize: 11.5, color: isDark ? '#cbd5e1' : '#444444', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Địa chỉ Email đăng ký
                </span>
              }
              name="email"
              rules={[
                { required: true, message: 'Vui lòng nhập email!' },
                { type: 'email', message: 'Địa chỉ email không hợp lệ!' },
              ]}
              style={{ marginBottom: 24 }}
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
                GỬI LIÊN KẾT KHÔI PHỤC <ArrowRightOutlined />
              </Button>
            </Form.Item>

            <div
              style={{
                textAlign: 'center',
                paddingTop: 18,
                borderTop: `1px solid ${isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight}`,
              }}
            >
              <Link
                to="/login"
                style={{
                  color: isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted,
                  fontSize: 13.5,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  textDecoration: 'none',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = STOREFRONT_COLORS.primary;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted;
                }}
              >
                <ArrowLeftOutlined style={{ fontSize: 11 }} /> Quay lại trang đăng nhập
              </Link>
            </div>
          </Form>
        </div>
      )}
    </AuthLayout>
  );
};

export default ForgotPasswordPage;
