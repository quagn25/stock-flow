import React from 'react';
import { Card, Row, Col, Skeleton, Space, Divider } from 'antd';
import { useTheme } from '../../context/ThemeContext';

export interface PageSkeletonProps {
  type?: 'dashboard' | 'table' | 'detail' | 'auth' | 'generic';
}

/**
 * Skeleton cho trang Dashboard (Admin, Staff, Customer)
 * Chiều cao và bố cục chuẩn tỷ lệ với Flux Dashboard để triệt tiêu CLS
 */
export const DashboardSkeleton: React.FC = () => {
  const { isDark } = useTheme();
  const cardBg = isDark ? '#141414' : '#ffffff';
  const bannerBg = isDark ? 'linear-gradient(135deg, #1f1f1f 0%, #141414 100%)' : 'linear-gradient(135deg, #e6f4ff 0%, #f0f5ff 100%)';

  return (
    <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 1. Greeting Banner Skeleton */}
      <div
        style={{
          background: bannerBg,
          padding: '28px 32px',
          borderRadius: '16px',
          minHeight: '130px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          boxShadow: isDark ? '0 4px 12px rgba(0,0,0,0.4)' : '0 4px 16px rgba(0,0,0,0.03)',
        }}
      >
        <div style={{ width: '60%' }}>
          <Skeleton.Input active size="large" style={{ width: '45%', height: 32, marginBottom: 12, borderRadius: 8 }} />
          <Skeleton.Input active size="small" style={{ width: '80%', height: 18, borderRadius: 6 }} />
        </div>
        <Space size="middle">
          <Skeleton.Button active style={{ width: 130, height: 38, borderRadius: 8 }} />
          <Skeleton.Button active style={{ width: 110, height: 38, borderRadius: 8 }} />
        </Space>
      </div>

      {/* 2. 4 Thẻ KPI Metrics Grid Skeleton */}
      <Row gutter={[16, 16]}>
        {[1, 2, 3, 4].map((i) => (
          <Col xs={24} sm={12} lg={6} key={i}>
            <Card
              bordered={false}
              style={{
                borderRadius: '12px',
                background: cardBg,
                height: '118px',
                display: 'flex',
                alignItems: 'center',
                boxShadow: isDark ? '0 2px 8px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.03)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', width: '100%', gap: '16px' }}>
                <Skeleton.Avatar active size={52} shape="square" style={{ borderRadius: 12 }} />
                <div style={{ flex: 1 }}>
                  <Skeleton.Input active size="small" style={{ width: '50%', height: 16, marginBottom: 8, borderRadius: 4 }} />
                  <Skeleton.Input active size="large" style={{ width: '80%', height: 26, borderRadius: 6 }} />
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      {/* 3. Main Chart (16 cols) + Top Products (8 cols) Skeleton */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card
            bordered={false}
            style={{
              borderRadius: '14px',
              background: cardBg,
              minHeight: '380px',
              boxShadow: isDark ? '0 2px 10px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <Skeleton.Input active style={{ width: 200, height: 24, borderRadius: 6 }} />
              <Skeleton.Button active style={{ width: 120, height: 28, borderRadius: 6 }} />
            </div>
            {/* Chart Area Simulation */}
            <div
              style={{
                height: '260px',
                display: 'flex',
                alignItems: 'flex-end',
                gap: '20px',
                padding: '20px 10px 0 10px',
              }}
            >
              {[40, 65, 30, 85, 55, 95, 70, 45, 80, 60, 90, 75].map((h, idx) => (
                <div
                  key={idx}
                  style={{
                    flex: 1,
                    height: `${h}%`,
                    background: isDark ? '#262626' : '#f0f0f0',
                    borderRadius: '6px 6px 0 0',
                    animation: 'pulse 1.5s ease-in-out infinite',
                  }}
                />
              ))}
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card
            bordered={false}
            style={{
              borderRadius: '14px',
              background: cardBg,
              minHeight: '380px',
              boxShadow: isDark ? '0 2px 10px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
              <Skeleton.Input active style={{ width: 160, height: 24, borderRadius: 6 }} />
              <Skeleton.Button active size="small" style={{ width: 60, height: 24, borderRadius: 6 }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {[1, 2, 3, 4, 5].map((item) => (
                <div key={item} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <Skeleton.Avatar active size={36} shape="square" style={{ borderRadius: 8 }} />
                  <div style={{ flex: 1 }}>
                    <Skeleton.Input active size="small" style={{ width: '70%', height: 16, marginBottom: 6, borderRadius: 4 }} />
                    <Skeleton.Input active size="small" style={{ width: '40%', height: 12, borderRadius: 4 }} />
                  </div>
                  <Skeleton.Input active size="small" style={{ width: 50, height: 16, borderRadius: 4 }} />
                </div>
              ))}
            </div>
          </Card>
        </Col>
      </Row>

      {/* 4. Bottom Row: Recent Orders Table & Low Stock Skeleton */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={15}>
          <Card
            bordered={false}
            style={{
              borderRadius: '14px',
              background: cardBg,
              minHeight: '260px',
              boxShadow: isDark ? '0 2px 10px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <Skeleton.Input active style={{ width: 180, height: 22, borderRadius: 6 }} />
              <Skeleton.Button active size="small" style={{ width: 70, height: 24, borderRadius: 6 }} />
            </div>
            <Skeleton active paragraph={{ rows: 4 }} />
          </Card>
        </Col>
        <Col xs={24} lg={9}>
          <Card
            bordered={false}
            style={{
              borderRadius: '14px',
              background: cardBg,
              minHeight: '260px',
              boxShadow: isDark ? '0 2px 10px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <Skeleton.Input active style={{ width: 160, height: 22, borderRadius: 6 }} />
              <Skeleton.Button active size="small" style={{ width: 60, height: 24, borderRadius: 6 }} />
            </div>
            <Skeleton active avatar paragraph={{ rows: 3 }} />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

/**
 * Skeleton cho các trang Quản lý dạng Table (Products, Orders, Customers, Inventory...)
 * Khớp hoàn toàn kích thước padding 24px, Card header, Search filter bar, Table header và 7 data rows
 */
export const TablePageSkeleton: React.FC = () => {
  const { isDark } = useTheme();
  const cardBg = isDark ? '#141414' : '#ffffff';
  const tableBorderColor = isDark ? '#303030' : '#f0f0f0';

  return (
    <div style={{ padding: '24px' }}>
      <Card
        bordered={false}
        style={{
          borderRadius: '12px',
          background: cardBg,
          boxShadow: isDark ? '0 2px 10px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.04)',
          minHeight: '620px',
        }}
      >
        {/* Header toolbar: Page Title & Add Button */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px',
            paddingBottom: '16px',
            borderBottom: `1px solid ${tableBorderColor}`,
          }}
        >
          <Skeleton.Input active style={{ width: 240, height: 32, borderRadius: 6 }} />
          <Skeleton.Button active style={{ width: 140, height: 36, borderRadius: 6 }} />
        </div>

        {/* Filter bar: Search box + Select filters + Reset */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
          <Skeleton.Input active style={{ width: 260, height: 36, borderRadius: 6 }} />
          <Skeleton.Input active style={{ width: 160, height: 36, borderRadius: 6 }} />
          <Skeleton.Input active style={{ width: 140, height: 36, borderRadius: 6 }} />
          <Skeleton.Button active style={{ width: 80, height: 36, borderRadius: 6 }} />
        </div>

        {/* Table Mockup */}
        <div style={{ border: `1px solid ${tableBorderColor}`, borderRadius: '8px', overflow: 'hidden' }}>
          {/* Table Header */}
          <div
            style={{
              background: isDark ? '#1f1f1f' : '#fafafa',
              padding: '14px 16px',
              display: 'flex',
              gap: '16px',
              borderBottom: `1px solid ${tableBorderColor}`,
            }}
          >
            <div style={{ flex: 1.5 }}><Skeleton.Input active size="small" style={{ width: '60%', height: 16 }} /></div>
            <div style={{ flex: 2 }}><Skeleton.Input active size="small" style={{ width: '70%', height: 16 }} /></div>
            <div style={{ flex: 1.5 }}><Skeleton.Input active size="small" style={{ width: '50%', height: 16 }} /></div>
            <div style={{ flex: 1.5 }}><Skeleton.Input active size="small" style={{ width: '60%', height: 16 }} /></div>
            <div style={{ flex: 1 }}><Skeleton.Input active size="small" style={{ width: '40%', height: 16 }} /></div>
          </div>

          {/* 7 Table Data Rows */}
          {[1, 2, 3, 4, 5, 6, 7].map((row) => (
            <div
              key={row}
              style={{
                padding: '14px 16px',
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                borderBottom: row < 7 ? `1px solid ${tableBorderColor}` : 'none',
                background: row % 2 === 0 ? (isDark ? '#161616' : '#fcfcfc') : cardBg,
              }}
            >
              <div style={{ flex: 1.5 }}>
                <Skeleton.Input active size="small" style={{ width: '80%', height: 16, borderRadius: 4 }} />
              </div>
              <div style={{ flex: 2, display: 'flex', alignItems: 'center', gap: 10 }}>
                <Skeleton.Avatar active size="small" shape="square" style={{ borderRadius: 4 }} />
                <Skeleton.Input active size="small" style={{ width: '65%', height: 16, borderRadius: 4 }} />
              </div>
              <div style={{ flex: 1.5 }}>
                <Skeleton.Input active size="small" style={{ width: '50%', height: 16, borderRadius: 4 }} />
              </div>
              <div style={{ flex: 1.5 }}>
                <Skeleton.Button active size="small" style={{ width: 85, height: 22, borderRadius: 10 }} />
              </div>
              <div style={{ flex: 1, display: 'flex', gap: 8 }}>
                <Skeleton.Button active size="small" style={{ width: 32, height: 28, borderRadius: 4 }} />
                <Skeleton.Button active size="small" style={{ width: 32, height: 28, borderRadius: 4 }} />
              </div>
            </div>
          ))}
        </div>

        {/* Table Pagination Footer */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px', gap: '8px' }}>
          <Skeleton.Button active size="small" style={{ width: 32, height: 32, borderRadius: 6 }} />
          <Skeleton.Button active size="small" style={{ width: 32, height: 32, borderRadius: 6 }} />
          <Skeleton.Button active size="small" style={{ width: 32, height: 32, borderRadius: 6 }} />
          <Skeleton.Button active size="small" style={{ width: 80, height: 32, borderRadius: 6 }} />
        </div>
      </Card>
    </div>
  );
};

/**
 * Skeleton cho trang Chi tiết (Customer Detail, Order Detail, Profile...)
 */
export const DetailPageSkeleton: React.FC = () => {
  const { isDark } = useTheme();
  const cardBg = isDark ? '#141414' : '#ffffff';

  return (
    <div style={{ padding: '24px' }}>
      {/* Top Bar with Back Button */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
        <Skeleton.Button active style={{ width: 40, height: 40, borderRadius: 8 }} />
        <div>
          <Skeleton.Input active style={{ width: 280, height: 28, borderRadius: 6, marginBottom: 8 }} />
          <Skeleton.Input active size="small" style={{ width: 180, height: 16, borderRadius: 4 }} />
        </div>
      </div>

      <Row gutter={[24, 24]}>
        {/* Main Column */}
        <Col xs={24} lg={16}>
          <Card bordered={false} style={{ borderRadius: '12px', background: cardBg, marginBottom: 24 }}>
            <Skeleton.Input active style={{ width: 160, height: 22, marginBottom: 20, borderRadius: 4 }} />
            <Skeleton active paragraph={{ rows: 6 }} />
          </Card>
          <Card bordered={false} style={{ borderRadius: '12px', background: cardBg }}>
            <Skeleton.Input active style={{ width: 180, height: 22, marginBottom: 20, borderRadius: 4 }} />
            <Skeleton active paragraph={{ rows: 5 }} />
          </Card>
        </Col>

        {/* Side Column */}
        <Col xs={24} lg={8}>
          <Card bordered={false} style={{ borderRadius: '12px', background: cardBg, marginBottom: 24, textAlign: 'center' }}>
            <Skeleton.Avatar active size={80} shape="circle" style={{ margin: '0 auto 16px auto', display: 'block' }} />
            <Skeleton.Input active style={{ width: 140, height: 22, margin: '0 auto 8px auto', borderRadius: 4, display: 'block' }} />
            <Skeleton.Input active size="small" style={{ width: 180, height: 16, margin: '0 auto 20px auto', borderRadius: 4, display: 'block' }} />
            <Divider />
            <Skeleton active paragraph={{ rows: 4 }} />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

/**
 * Skeleton cho các trang Auth (Login, Register, Forgot Password)
 */
export const AuthPageSkeleton: React.FC = () => {
  const { isDark } = useTheme();
  const cardBg = isDark ? '#141414' : '#ffffff';

  return (
    <div
      style={{
        minHeight: '80vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}
    >
      <Card
        bordered={false}
        style={{
          width: '100%',
          maxWidth: 420,
          borderRadius: '16px',
          background: cardBg,
          padding: '24px 16px',
          boxShadow: isDark ? '0 8px 24px rgba(0,0,0,0.5)' : '0 8px 30px rgba(0,0,0,0.06)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <Skeleton.Avatar active size={56} shape="circle" style={{ margin: '0 auto 16px auto', display: 'block' }} />
          <Skeleton.Input active style={{ width: 180, height: 26, margin: '0 auto 8px auto', borderRadius: 6, display: 'block' }} />
          <Skeleton.Input active size="small" style={{ width: 240, height: 16, margin: '0 auto', borderRadius: 4, display: 'block' }} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <Skeleton.Input active size="small" style={{ width: 90, height: 14, marginBottom: 6, borderRadius: 4 }} />
            <Skeleton.Input active style={{ width: '100%', height: 42, borderRadius: 8 }} />
          </div>
          <div>
            <Skeleton.Input active size="small" style={{ width: 70, height: 14, marginBottom: 6, borderRadius: 4 }} />
            <Skeleton.Input active style={{ width: '100%', height: 42, borderRadius: 8 }} />
          </div>
          <Skeleton.Button active style={{ width: '100%', height: 44, borderRadius: 8, marginTop: 12 }} />
        </div>
      </Card>
    </div>
  );
};

/**
 * Universal Page Skeleton Component
 * Tự động render khung xương chuẩn theo loại trang được chỉ định
 */
export const PageSkeleton: React.FC<PageSkeletonProps> = ({ type = 'table' }) => {
  switch (type) {
    case 'dashboard':
      return <DashboardSkeleton />;
    case 'table':
      return <TablePageSkeleton />;
    case 'detail':
      return <DetailPageSkeleton />;
    case 'auth':
      return <AuthPageSkeleton />;
    case 'generic':
    default:
      return <TablePageSkeleton />;
  }
};

export default PageSkeleton;
