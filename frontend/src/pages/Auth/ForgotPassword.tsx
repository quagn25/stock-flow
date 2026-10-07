import React, { useState } from 'react';
import { Form, Input, Button, Alert } from 'antd';
import { useForgotPasswordMutation } from '../../features/auth/authApi';
import { Link } from 'react-router-dom';
import { ArrowRightOutlined, ArrowLeftOutlined, SafetyCertificateFilled } from '@ant-design/icons';

export const ForgotPassword: React.FC = () => {
  const [forgotPassword, { isLoading, isSuccess }] = useForgotPasswordMutation();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const onFinish = async (values: { email: string }) => {
    try {
      setErrorMsg(null);
      await forgotPassword(values).unwrap();
    } catch (error) {
      const err = error as { data?: { description?: string, message?: string } };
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
              <path d="M2 12L12 17L22 12M2 7L12 12L22 7M12 2L2 7L12 12L22 7L12 2Z" stroke="#0D9468" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <span style={{ fontSize: '24px', fontWeight: 800, color: '#111', letterSpacing: '-0.5px' }}>StockFlow<span style={{ color: '#0D9468' }}>.</span></span>
        </div>
        <div style={{ fontSize: '11px', fontWeight: 700, color: '#9CA3AF', letterSpacing: '2px' }}>SUPPLY OPERATING SYSTEM</div>
      </div>

      {/* Card */}
      <div style={{ backgroundColor: '#FFFFFF', width: '100%', maxWidth: '440px', borderRadius: '24px', padding: '40px 32px', boxShadow: '0 10px 40px rgba(0,0,0,0.04)' }}>
        
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ fontSize: '28px', fontWeight: 700, color: '#111', margin: '0 0 8px 0', letterSpacing: '-0.5px' }}>Khôi phục mật khẩu</h2>
          <p style={{ color: '#6B7280', fontSize: '14px', margin: 0 }}>Nhập email được liên kết với tài khoản của bạn để nhận liên kết cài đặt lại.</p>
        </div>

        {isSuccess ? (
          <div style={{ textAlign: 'center' }}>
            <Alert
              message="Đã gửi liên kết"
              description="Vui lòng kiểm tra hộp thư đến để lấy liên kết cài đặt lại mật khẩu."
              type="success"
              style={{ borderRadius: '8px', marginBottom: '24px', textAlign: 'left', backgroundColor: '#ECFDF5', border: '1px solid #D1FAE5' }}
            />
            <Link to="/login">
              <Button 
                block 
                style={{ height: '52px', borderRadius: '12px', fontSize: '15px', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
              >
                <ArrowLeftOutlined style={{ fontSize: '12px' }} /> Quay lại đăng nhập
              </Button>
            </Link>
          </div>
        ) : (
          <>
            {errorMsg && <Alert message={errorMsg} type="error" showIcon style={{ marginBottom: 24, borderRadius: '8px' }} />}
            <Form
              name="forgot_password_form"
              layout="vertical"
              onFinish={onFinish}
              requiredMark={false}
              size="large"
            >
              <Form.Item
                label={<span style={{ fontWeight: 700, fontSize: '11px', color: '#4B5563', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Email công việc</span>}
                name="email"
                rules={[
                  { required: true, message: 'Vui lòng nhập email!' },
                  { type: 'email', message: 'Email không hợp lệ!' },
                ]}
                style={{ marginBottom: '24px' }}
              >
                <Input 
                  placeholder="name@company.com" 
                  suffix={<span style={{ color: '#9CA3AF', fontSize: '16px', fontWeight: 500 }}>@</span>}
                  style={{ height: '48px', borderRadius: '10px', fontSize: '14px' }}
                />
              </Form.Item>

              <Form.Item style={{ marginBottom: '24px' }}>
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

              <div style={{ textAlign: 'center', fontSize: '13px', color: '#9CA3AF', fontWeight: 500 }}>
                <Link to="/login" style={{ color: '#6B7280', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                   <ArrowLeftOutlined style={{ fontSize: '10px' }} /> Quay lại đăng nhập
                </Link>
              </div>
            </Form>
          </>
        )}
      </div>

      {/* Info Banner under card */}
      {!isSuccess && (
        <div style={{ 
          marginTop: '24px', 
          maxWidth: '440px', 
          width: '100%',
          backgroundColor: '#F0FDF4', 
          border: '1px solid #DCFCE7',
          borderRadius: '12px', 
          padding: '16px',
          display: 'flex',
          gap: '12px',
          alignItems: 'flex-start'
        }}>
          <SafetyCertificateFilled style={{ color: '#22C55E', fontSize: '18px', marginTop: '2px' }} />
          <p style={{ margin: 0, fontSize: '12px', color: '#166534', lineHeight: 1.5 }}>
            Nếu bạn không nhận được email sau 5 phút, vui lòng kiểm tra thư mục spam hoặc liên hệ quản trị viên IT đơn vị của bạn.
          </p>
        </div>
      )}
    </div>
  );
};

export default ForgotPassword;
