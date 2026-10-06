import React, { useState } from 'react';
import { Form, Input, Button, Alert } from 'antd';
import { useLoginMutation } from '../../features/auth/authApi';
import { useAppDispatch } from '../../store/hooks';
import { setCredentials } from '../../features/auth/authSlice';
import { useNavigate, Link } from 'react-router-dom';
import type { LoginRequest } from '../../features/auth/types';
import {ArrowRightOutlined} from '@ant-design/icons';

export const Login: React.FC = () => {
  const [login, { isLoading }] = useLoginMutation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const onFinish = async (values: LoginRequest) => {
    try {
      setErrorMsg(null);
      const result = await login(values).unwrap();
      dispatch(setCredentials(result));
      navigate('/');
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
          <div style={{ color: '#0D9468', fontSize: '11px', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '8px' }}>Chào mừng trở lại</div>
          <h2 style={{ fontSize: '28px', fontWeight: 700, color: '#111', margin: '0 0 8px 0', letterSpacing: '-0.5px' }}>Đăng nhập tài khoản</h2>
          <p style={{ color: '#6B7280', fontSize: '14px', margin: 0 }}>Truy cập không gian làm việc an toàn của doanh nghiệp bạn.</p>
        </div>

        {errorMsg && (
          <Alert message={errorMsg} type="error" showIcon style={{ marginBottom: 24, borderRadius: '8px' }} />
        )}

        <Form
          name="login_form"
          layout="vertical"
          onFinish={onFinish}
          requiredMark={false}
          size="large"
          className="new-login-form"
        >
          <Form.Item
            label={<span style={{ fontWeight: 700, fontSize: '11px', color: '#4B5563', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Email công việc</span>}
            name="email"
            rules={[{ required: true, message: 'Vui lòng nhập email!' }, { type: 'email', message: 'Email không hợp lệ!' }]}
            style={{ marginBottom: '20px' }}
          >
            <Input 
              placeholder="name@company.com" 
              suffix={<span style={{ color: '#9CA3AF', fontSize: '16px', fontWeight: 500 }}>@</span>}
              style={{ height: '48px', borderRadius: '10px', fontSize: '14px' }}
            />
          </Form.Item>

          <Form.Item
            label={
              <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                <span style={{ fontWeight: 700, fontSize: '11px', color: '#4B5563', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Mật khẩu</span>
                <Link to="/forgot-password" style={{ color: '#0D9468', fontSize: '12px', fontWeight: 600 }}>Quên mật khẩu?</Link>
              </div>
            }
            name="password"
            rules={[{ required: true, message: 'Vui lòng nhập mật khẩu!' }]}
            style={{ marginBottom: '24px' }}
          >
            <Input.Password 
              placeholder="••••••••••••" 
              style={{ height: '48px', borderRadius: '10px', fontSize: '14px' }}
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: '32px' }}>
            <Button 
              type="primary" 
              htmlType="submit" 
              loading={isLoading} 
              block 
              style={{ height: '52px', borderRadius: '12px', backgroundColor: '#0B1121', color: '#FFF', fontSize: '15px', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', border: 'none', boxShadow: 'none' }}
            >
              Đăng nhập vào hệ thống <ArrowRightOutlined />
            </Button>
          </Form.Item>

          <div style={{ textAlign: 'center', fontSize: '13px', color: '#6B7280', paddingTop: '24px', borderTop: '1px solid #F3F4F6' }}>
            Doanh nghiệp bạn chưa có tài khoản?{' '}
            <Link to="/register" style={{ color: '#0D9468', fontWeight: 600 }}>Đăng ký ngay</Link>
          </div>
        </Form>
      </div>
    </div>
  );
};

export default Login;
