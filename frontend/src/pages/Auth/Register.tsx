import React, { useState } from 'react';
import { Form, Input, Button, Alert, Checkbox } from 'antd';
import { useRegisterMutation } from '../../features/auth/authApi';
import { useNavigate, Link } from 'react-router-dom';
import type { RegisterRequest } from '../../features/auth/types';
import { UserOutlined, ArrowRightOutlined } from '@ant-design/icons';

export const Register: React.FC = () => {
  const [register, { isLoading }] = useRegisterMutation();
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const onFinish = async (values: RegisterRequest) => {
    try {
      setErrorMsg(null);
      await register(values).unwrap();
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
          <div style={{ color: '#0D9468', fontSize: '11px', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '8px' }}>Khởi tạo không gian làm việc</div>
          <h2 style={{ fontSize: '28px', fontWeight: 700, color: '#111', margin: '0 0 8px 0', letterSpacing: '-0.5px' }}>Khởi tạo tài khoản</h2>
          <p style={{ color: '#6B7280', fontSize: '14px', margin: 0 }}>Chỉ mất vài phút để thiết lập không gian quản lý.</p>
        </div>

        {errorMsg && (
          <Alert message={errorMsg} type="error" showIcon style={{ marginBottom: 24, borderRadius: '8px' }} />
        )}

        <Form
          name="register_form"
          layout="vertical"
          onFinish={onFinish}
          requiredMark={false}
          size="large"
        >
          <Form.Item
            label={<span style={{ fontWeight: 700, fontSize: '11px', color: '#4B5563', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Họ và tên</span>}
            name="fullName"
            rules={[{ required: true, message: 'Vui lòng nhập họ tên!' }]}
            style={{ marginBottom: '20px' }}
          >
            <Input 
              placeholder="Tên đầy đủ của bạn" 
              suffix={<UserOutlined style={{ color: '#9CA3AF' }} />}
              style={{ height: '48px', borderRadius: '10px', fontSize: '14px' }}
            />
          </Form.Item>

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
            label={<span style={{ fontWeight: 700, fontSize: '11px', color: '#4B5563', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Mật khẩu bảo mật</span>}
            name="password"
            rules={[
              { required: true, message: 'Vui lòng nhập mật khẩu!' },
              { min: 6, message: 'Mật khẩu phải có ít nhất 6 ký tự!' },
            ]}
            style={{ marginBottom: '20px' }}
          >
            <Input.Password 
              placeholder="Tối thiểu 8 ký tự" 
              style={{ height: '48px', borderRadius: '10px', fontSize: '14px' }}
            />
          </Form.Item>

          <Form.Item
            label={<span style={{ fontWeight: 700, fontSize: '11px', color: '#4B5563', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Xác nhận mật khẩu</span>}
            name="confirmPassword"
            dependencies={['password']}
            rules={[
              { required: true, message: 'Vui lòng xác nhận mật khẩu!' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('password') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('Hai mật khẩu không khớp!'));
                },
              }),
            ]}
            style={{ marginBottom: '24px' }}
          >
            <Input.Password 
              placeholder="Nhập lại mật khẩu" 
              style={{ height: '48px', borderRadius: '10px', fontSize: '14px' }}
            />
          </Form.Item>

          <Form.Item name="agreement" valuePropName="checked" rules={[{ validator: (_, value) => value ? Promise.resolve() : Promise.reject(new Error('Vui lòng đồng ý với điều khoản')) }]} style={{ marginBottom: '24px' }}>
            <Checkbox style={{ color: '#6B7280', fontSize: '13px', fontWeight: 500 }}>
              Tôi đồng ý với <span style={{ color: '#4B5563', fontWeight: 600, textDecoration: 'underline' }}>Điều khoản</span> và <span style={{ color: '#4B5563', fontWeight: 600, textDecoration: 'underline' }}>Chính sách bảo mật</span>.
            </Checkbox>
          </Form.Item>

          <Form.Item style={{ marginBottom: '32px' }}>
            <Button 
              type="primary" 
              htmlType="submit" 
              loading={isLoading} 
              block 
              style={{ height: '52px', borderRadius: '12px', backgroundColor: '#0B1121', color: '#FFF', fontSize: '15px', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', border: 'none', boxShadow: 'none' }}
            >
              Tạo tài khoản <ArrowRightOutlined />
            </Button>
          </Form.Item>

          <div style={{ textAlign: 'center', fontSize: '13px', color: '#6B7280', paddingTop: '24px', borderTop: '1px solid #F3F4F6' }}>
            Đã có tài khoản?{' '}
            <Link to="/login" style={{ color: '#111827', fontWeight: 700 }}>Đăng nhập ngay</Link>
          </div>
        </Form>
      </div>
    </div>
  );
};

export default Register;
