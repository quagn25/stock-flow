import React from 'react';
import { Row, Col } from 'antd';

interface AuthLayoutProps {
  children: React.ReactNode;
  leftPanelContent?: React.ReactNode;
  leftPanelBg?: string;
  leftPanelColor?: string;
}

const DefaultLeftPanel = () => (
  <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
    <div>
      <div style={{ display: 'inline-flex', alignItems: 'center', marginBottom: '80px' }}>
        <span style={{ fontSize: '22px', fontWeight: 700, letterSpacing: '-0.5px' }}>StockFlow.</span>
      </div>
      <h1 style={{ fontFamily: 'var(--font-sans)', fontSize: '56px', letterSpacing: '-2px', lineHeight: 1.1, margin: '0 0 24px 0', color: '#fff', fontWeight: 600 }}>
        Hệ điều hành<br />kho hàng.
      </h1>
      <p style={{ fontSize: '18px', opacity: 0.7, lineHeight: 1.5, maxWidth: '85%', fontWeight: 400 }}>
        Nền tảng quản lý chuỗi cung ứng chuyên nghiệp. Xây dựng cho doanh nghiệp hiện đại.
      </p>
    </div>
    
    <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', fontSize: '12px', opacity: 0.5, alignItems: 'center', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 500 }}>
      <span>© 2026 StockFlow Inc.</span>
      <span>Hệ thống: Trực tuyến</span>
    </div>
  </div>
);

export const AuthLayout: React.FC<AuthLayoutProps> = ({ 
  children, 
  leftPanelContent,
  leftPanelBg = 'var(--color-primary-dark)',
  leftPanelColor = '#ffffff'
}) => {
  return (
    <Row style={{ minHeight: '100vh', backgroundColor: 'var(--color-bg-light)' }}>
      {/* Left Panel - Hidden on mobile (xs) */}
      <Col xs={0} md={10} lg={11} style={{ 
        backgroundColor: leftPanelBg, 
        color: leftPanelColor,
        padding: 'clamp(40px, 6vw, 80px) clamp(40px, 5vw, 60px)',
        display: 'flex',
        flexDirection: 'column'
      }}>
        {leftPanelContent || <DefaultLeftPanel />}
      </Col>
      
      {/* Right Form Panel */}
      <Col xs={24} md={14} lg={13} style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center',
        padding: '24px',
        position: 'relative'
      }}>
        <div style={{ width: '100%', maxWidth: '440px' }}>
          {children}
        </div>
      </Col>
    </Row>
  );
};

export default AuthLayout;
