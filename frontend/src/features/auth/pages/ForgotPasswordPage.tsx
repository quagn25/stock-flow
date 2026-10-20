import React, { useState } from 'react';
import { Form, Input, Button, Alert } from 'antd';
import { useForgotPasswordMutation } from '../authApi';
import { Link } from 'react-router-dom';
import { ArrowRightOutlined, ArrowLeftOutlined, SafetyCertificateFilled } from '@ant-design/icons';

export const ForgotPasswordPage: React.FC = () => {
  const [forgotPassword, { isLoading, isSuccess }] = useForgotPasswordMutation();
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
    <div style={{ 
      minHeight: '100vh', 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center', 
      justifyContent: 'center', 
      backgroundColor: '#F8F9FA', 
      backgroundImage: 'radial-gradient(#E2E8F0 1px, transparent 0)',
      backgroundSize: '24px 24px',
      padding: '24px', 
      fontFamily: 'var(--font-sans)' 
    }}>
      
      {/* Header outside card */}
      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '8px' }}>
          <div style={{ width: '32px', height: '32px', backgroundColor: '#032B20', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M2 12L12 17L22 12M2 7L12 12L22 7M12 2L2 7L12 12L22 7M12 2Z" stroke="#0D9468" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <span style={{ fontSize: '24px', fontWeight: 800, color: '#111', letterSpacing: '-0.5px' }}>StockFlow<span style={{ color: '#0D9468' }}>.</span></span>
        </div>
        <div style={{ fontSize: '11px', fontWeight: 700, color: '#9CA3AF', letterSpacing: '2px' }}>SUPPLY OPERATING SYSTEM</div>
      </div>

      {/* Card */}
      <div style={{ backgroundColor: '#FFFFFF', width: '100%', maxWidth: '440px', borderRadius: '24px', padding: '40px 32px', boxShadow: '0 10px 40px rgba(0,0,0,0.04)' }}>
        
        {isSuccess ? (
          <div style={{ textAlign: 'center' }}>
            <div style={{ 
              width: '56px', 
              height: '56px', 
              backgroundColor: '#ECFDF5', 
              color: '#0D9468', 
              borderRadius: '50%', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              margin: '0 auto 20px auto',
              fontSize: '28px'
            }}>
              <SafetyCertificateFilled />
            </div>
            
            <h2 style={{ fontSize: '24px', fontWeight: 700, color: '#111', margin: '0 0 8px 0', letterSpacing: '-0.5px' }}>Kiểm tra hòm thư của bạn</h2>
            <p style={{ color: '#4B5563', fontSize: '14px', lineHeight: '1.6', margin: '0 0 24px 0' }}>
              Chúng tôi đã gửi hướng dẫn kèm đường dẫn bảo mật để tạo lại mật khẩu vào địa chỉ email của bạn.
            </p>

            <Link to="/login">
              <Button 
                type="primary" 
                block 
                style={{ height: '48px', borderRadius: '12px', backgroundColor: '#0B1121', color: '#FFF', fontSize: '14px', fontWeight: 600, border: 'none' }}
              >
                Quay lại đăng nhập
              </Button>
            </Link>
          </div>
        ) : (
          <div>
            <div style={{ marginBottom: '24px' }}>
              <div style={{ color: '#0D9468', fontSize: '11px', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '8px' }}>Bảo mật tài khoản</div>
              <h2 style={{ fontSize: '28px', fontWeight: 700, color: '#111', margin: '0 0 8px 0', letterSpacing: '-0.5px' }}>Quên mật khẩu?</h2>
              <p style={{ color: '#6B7280', fontSize: '14px', margin: 0 }}>Đừng lo lắng! Nhập địa chỉ email doanh nghiệp để nhận liên kết khôi phục.</p>
            </div>

            {errorMsg && (
              <Alert message={errorMsg} type="error" showIcon style={{ marginBottom: 24, borderRadius: '8px' }} />
            )}

            <Form
              name="forgot_password_form"
              layout="vertical"
              onFinish={onFinish}
              requiredMark={false}
              size="large"
            >
              <Form.Item
                label={<span style={{ fontWeight: 700, fontSize: '11px', color: '#4B5563', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Email đăng ký</span>}
                name="email"
                rules={[{ required: true, message: 'Vui lòng nhập email!' }, { type: 'email', message: 'Email không hợp lệ!' }]}
                style={{ marginBottom: '24px' }}
              >
                <Input 
                  placeholder="name@company.com" 
                  suffix={<span style={{ color: '#9CA3AF', fontSize: '16px', fontWeight: 500 }}>@</span>}
                  style={{ height: '48px', borderRadius: '10px', fontSize: '14px' }}
                />
              </Form.Item>

              <Form.Item style={{ marginBottom: '16px' }}>
                <Button 
                  type="primary" 
                  htmlType="submit" 
                  loading={isLoading} 
                  block 
                  style={{ height: '52px', borderRadius: '12px', backgroundColor: '#0B1121', color: '#FFF', fontSize: '15px', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', border: 'none', boxShadow: 'none' }}
                >
                  Gửi liên kết khôi phục <ArrowRightOutlined />
                </Button>
              </Form.Item>

              <div style={{ textAlign: 'center', paddingTop: '16px', borderTop: '1px solid #F3F4F6' }}>
                <Link to="/login" style={{ color: '#6B7280', fontSize: '13px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <ArrowLeftOutlined style={{ fontSize: '11px' }} /> Quay lại trang đăng nhập
                </Link>
              </div>
            </Form>
          </div>
        )}
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
