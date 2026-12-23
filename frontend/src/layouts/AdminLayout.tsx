import React, { useState, useMemo } from 'react';
import { Layout, Menu, Button, Avatar, Dropdown, Space, Tag, Tooltip, Drawer, Grid } from 'antd';
import type { MenuProps } from 'antd';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  DashboardOutlined,
  ShoppingCartOutlined,
  UserOutlined,
  CreditCardOutlined,
  ShoppingOutlined,
  TagsOutlined,
  InboxOutlined,
  ShopOutlined,
  FileTextOutlined,
  BarChartOutlined,
  CalculatorOutlined,
  StarOutlined,
  GiftOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  LogoutOutlined,
  EyeOutlined,
  DownOutlined,
  SunOutlined,
  MoonOutlined,
  SettingOutlined,
  TeamOutlined,
  IdcardOutlined,
} from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { clearSessionState } from '../store/api';
import { useLogoutMutation } from '../features/auth/authApi';
import { useTheme } from '../context/ThemeContext';
import NotificationBell from '../components/NotificationBell';
import { ConfirmModal } from '../components/common';
import { useGetMetricsQuery } from '../features/dashboard/dashboardApi';

const { Header, Sider, Content } = Layout;

type MenuItem = Required<MenuProps>['items'][number];

const AdminLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const { isDark, toggleTheme } = useTheme();
  const screens = Grid.useBreakpoint();
  const isMobile = screens.lg === false;
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, refreshToken } = useAppSelector((state) => state.auth);
  const [logoutApi] = useLogoutMutation();
  const isPosRoute = location.pathname.startsWith('/admin/pos');
  const effectiveCollapsed = isMobile ? false : collapsed;

  const { data: sidebarMetrics } = useGetMetricsQuery('month');
  const invVal = sidebarMetrics?.currentInventoryValue;
  const safeRatio = sidebarMetrics?.safeStockRatio;

  const handleLogout = () => {
    setLogoutConfirmOpen(true);
  };

  const confirmLogout = async () => {
    setLogoutConfirmOpen(false);
    try {
      await logoutApi({ refreshToken }).unwrap();
    } catch {
      // Ignore network errors during logout
    } finally {
      clearSessionState(dispatch);
      navigate('/login');
    }
  };

  // Determine active key based on pathname
  const selectedKey = useMemo(() => {
    const path = location.pathname;
    if (path === '/admin') return 'dashboard';
    if (path.startsWith('/admin/pos')) return 'pos';
    if (path.startsWith('/admin/orders')) return 'orders';
    if (path.startsWith('/admin/coupons')) return 'coupons';
    if (path.startsWith('/admin/customers')) return 'customers';
    if (path.startsWith('/admin/payments')) return 'payments';
    if (path.startsWith('/admin/products')) return 'products';
    if (path.startsWith('/admin/categories')) return 'categories';
    if (path.startsWith('/admin/inventory')) return 'inventory';
    if (path.startsWith('/admin/suppliers')) return 'suppliers';
    if (path.startsWith('/admin/purchase-orders')) return 'purchase-orders';
    if (path.startsWith('/admin/reviews')) return 'reviews';
    if (path.startsWith('/admin/reports/xnt')) return 'reports-xnt';
    if (path.startsWith('/admin/reports')) return 'reports';
    if (path.startsWith('/admin/settings')) return 'settings';
    if (path.startsWith('/admin/staff')) return 'staff';
    if (path.startsWith('/admin/users')) return 'users';
    if (path.startsWith('/admin/profile')) return 'profile';
    return 'dashboard';
  }, [location.pathname]);

  const menuItems: MenuItem[] = [
    {
      type: 'group',
      label: !effectiveCollapsed ? <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', letterSpacing: '0.08em' }}>TỔNG QUAN</span> : null,
      children: [
        {
          key: 'dashboard',
          icon: <DashboardOutlined style={{ fontSize: 16 }} />,
          label: <Link to="/admin">Dashboard</Link>,
        },
      ],
    },
    {
      type: 'group',
      label: !effectiveCollapsed ? <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', letterSpacing: '0.08em' }}>BÁN HÀNG</span> : null,
      children: [
        {
          key: 'pos',
          icon: <ShopOutlined style={{ fontSize: 16, color: '#10b981' }} />,
          label: (
            <Link to="/admin/pos" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>Bán hàng POS</span>
              {!effectiveCollapsed && (
                <Tag color="success" style={{ margin: 0, fontSize: 10, lineHeight: '18px', padding: '0 6px', borderRadius: 4 }}>
                  Quầy
                </Tag>
              )}
            </Link>
          ),
        },
        {
          key: 'orders',
          icon: <ShoppingCartOutlined style={{ fontSize: 16 }} />,
          label: <Link to="/admin/orders">Đơn hàng</Link>,
        },
        {
          key: 'coupons',
          icon: <GiftOutlined style={{ fontSize: 16, color: '#f59e0b' }} />,
          label: <Link to="/admin/coupons">Khuyến mãi</Link>,
        },
        {
          key: 'customers',
          icon: <UserOutlined style={{ fontSize: 16 }} />,
          label: <Link to="/admin/customers">Khách hàng</Link>,
        },
        {
          key: 'payments',
          icon: <CreditCardOutlined style={{ fontSize: 16 }} />,
          label: <Link to="/admin/payments">Thanh toán</Link>,
        },
      ],
    },
    {
      type: 'group',
      label: !effectiveCollapsed ? <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', letterSpacing: '0.08em' }}>SẢN PHẨM &amp; KHO</span> : null,
      children: [
        {
          key: 'products',
          icon: <ShoppingOutlined style={{ fontSize: 16 }} />,
          label: <Link to="/admin/products">Sản phẩm</Link>,
        },
        {
          key: 'categories',
          icon: <TagsOutlined style={{ fontSize: 16 }} />,
          label: <Link to="/admin/categories">Danh mục</Link>,
        },
        {
          key: 'inventory',
          icon: <InboxOutlined style={{ fontSize: 16 }} />,
          label: <Link to="/admin/inventory">Quản lý kho</Link>,
        },
        {
          key: 'suppliers',
          icon: <ShopOutlined style={{ fontSize: 16 }} />,
          label: <Link to="/admin/suppliers">Nhà cung cấp</Link>,
        },
        {
          key: 'purchase-orders',
          icon: <FileTextOutlined style={{ fontSize: 16 }} />,
          label: <Link to="/admin/purchase-orders">Đơn nhập hàng (PO)</Link>,
        },
        {
          key: 'reviews',
          icon: <StarOutlined style={{ fontSize: 16 }} />,
          label: <Link to="/admin/reviews">Đánh giá sản phẩm</Link>,
        },
      ],
    },
    {
      type: 'group',
      label: !effectiveCollapsed ? <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', letterSpacing: '0.08em' }}>PHÂN TÍCH & BÁO CÁO</span> : null,
      children: [
        {
          key: 'reports-xnt',
          icon: <CalculatorOutlined style={{ fontSize: 16, color: '#10b981' }} />,
          label: (
            <Link to="/admin/reports/xnt" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>Báo cáo XNT</span>
              {!effectiveCollapsed && (
                <span
                  style={{
                    fontSize: 9.5,
                    padding: '1px 5px',
                    borderRadius: 4,
                    backgroundColor: 'rgba(16, 185, 129, 0.2)',
                    color: '#34d399',
                    fontWeight: 700,
                  }}
                >
                  XNT
                </span>
              )}
            </Link>
          ),
        },
        {
          key: 'reports',
          icon: <BarChartOutlined style={{ fontSize: 16 }} />,
          label: <Link to="/admin/reports">Báo cáo Doanh thu</Link>,
        },
      ],
    },
    {
      type: 'group',
      label: !effectiveCollapsed ? <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', letterSpacing: '0.08em' }}>HỆ THỐNG</span> : null,
      children: [
        {
          key: 'users',
          icon: <IdcardOutlined style={{ fontSize: 16 }} />,
          label: <Link to="/admin/users">Người dùng</Link>,
        },
        {
          key: 'staff',
          icon: <TeamOutlined style={{ fontSize: 16 }} />,
          label: <Link to="/admin/staff">Quản lý nhân viên</Link>,
        },
        {
          key: 'settings',
          icon: <SettingOutlined style={{ fontSize: 16 }} />,
          label: <Link to="/admin/settings">Cài đặt Cửa hàng</Link>,
        },
        {
          key: 'profile',
          icon: <UserOutlined style={{ fontSize: 16 }} />,
          label: <Link to="/admin/profile">Hồ sơ Quản trị</Link>,
        },
      ],
    },
  ];

  const userInitials = (() => {
    if (!user?.fullName) return 'AD';
    const parts = user.fullName.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return user.fullName.slice(0, 2).toUpperCase();
  })();

  const profileMenuItems: MenuProps['items'] = [
    {
      key: 'user-info',
      disabled: true,
      label: (
        <div style={{ padding: '4px 0', cursor: 'default' }}>
          <div style={{ fontWeight: 600, color: isDark ? '#f8fafc' : '#1e293b' }}>{user?.fullName || 'Administrator'}</div>
          <div style={{ fontSize: 12, color: isDark ? '#94a3b8' : '#64748b' }}>{user?.email || 'admin@stockflow.vn'}</div>
        </div>
      ),
    },
    { type: 'divider' },
    {
      key: 'storefront',
      icon: <EyeOutlined />,
      label: <Link to="/">Xem Storefront (Khách hàng)</Link>,
    },
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: <Link to="/admin/profile">Hồ sơ cá nhân</Link>,
    },
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: <Link to="/admin/settings">Cài đặt Cửa hàng</Link>,
    },
    { type: 'divider' },
    {
      key: 'logout',
      icon: <LogoutOutlined style={{ color: '#ef4444' }} />,
      danger: true,
      label: 'Đăng xuất',
      onClick: handleLogout,
    },
  ];

  const sidebarContent = (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', backgroundColor: '#090d16' }}>
      {/* Brand Header */}
      <div
        style={{
          height: 64,
          padding: effectiveCollapsed ? '0' : '0 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: effectiveCollapsed ? 'center' : 'flex-start',
          gap: 12,
          borderBottom: '1px solid #1e293b',
          transition: 'all 0.3s',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 12px rgba(16, 185, 129, 0.25)',
            flexShrink: 0,
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M2 12L12 17L22 12M2 7L12 12L22 7M12 2L2 7L12 12L22 7Z" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>

        {!effectiveCollapsed && (
          <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 17, fontWeight: 800, color: '#f8fafc', letterSpacing: '-0.4px' }}>
                StockFlow
              </span>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  backgroundColor: 'rgba(16, 185, 129, 0.15)',
                  color: '#34d399',
                  padding: '1px 6px',
                  borderRadius: 4,
                  letterSpacing: '0.05em',
                }}
              >
                PRO
              </span>
            </div>
            <span style={{ fontSize: 10, fontWeight: 600, color: '#64748b', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
              Admin Console
            </span>
          </div>
        )}
      </div>

      {/* Navigation Menu */}
      <div style={{ flex: 1, padding: '12px 8px', overflowY: 'auto' }}>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={() => isMobile && setMobileMenuOpen(false)}
          style={{
            backgroundColor: 'transparent',
            borderRight: 'none',
            fontSize: 13.5,
            fontWeight: 500,
          }}
        />
      </div>

      {/* Live Inventory Mini Card */}
      {!effectiveCollapsed && (
        <div
          style={{
            margin: '8px 12px 12px 12px',
            padding: '12px 14px',
            borderRadius: 12,
            background: 'linear-gradient(135deg, #13315c 0%, #0b2545 100%)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            color: '#ffffff',
            flexShrink: 0,
          }}
        >
          <div style={{ fontSize: 10.5, fontWeight: 700, color: '#93b4de', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Giá trị tồn kho hiện tại
          </div>
          <div style={{ fontSize: 16, fontWeight: 800, marginTop: 2, fontVariantNumeric: 'tabular-nums', color: '#ffffff' }}>
            {invVal === undefined
              ? '—'
              : invVal >= 1_000_000
              ? (invVal / 1_000_000).toFixed(1) + ' Tr ₫'
              : invVal.toLocaleString('vi-VN') + ' ₫'}
          </div>

          <div style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.12)', margin: '8px 0 6px 0', overflow: 'hidden' }}>
            <div
              style={{
                width: safeRatio === undefined ? '0%' : Math.min(100, Math.max(5, safeRatio)) + '%',
                height: '100%',
                background: 'linear-gradient(90deg, #38bdf8, #34d399)',
              }}
            />
          </div>
          <div style={{ fontSize: 10.5, color: '#bfdbfe', display: 'flex', justifyContent: 'space-between' }}>
            <span>Tồn an toàn</span>
            <strong>{safeRatio === undefined ? '—' : `${Math.round(safeRatio)}%`}</strong>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 10 }}>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/admin/purchase-orders');
              }}
              style={{
                padding: '5px 8px',
                borderRadius: 6,
                border: 'none',
                backgroundColor: '#059669',
                color: '#ffffff',
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer',
                textAlign: 'center',
              }}
            >
              + Nhập PO
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/admin/orders');
              }}
              style={{
                padding: '5px 8px',
                borderRadius: 6,
                border: '1px solid rgba(255,255,255,0.2)',
                backgroundColor: 'rgba(255,255,255,0.08)',
                color: '#ffffff',
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer',
                textAlign: 'center',
              }}
            >
              − Xuất bán
            </button>
          </div>
        </div>
      )}

      {/* Sidebar Footer User Profile */}
      <div
        style={{
          padding: effectiveCollapsed ? '16px 8px' : '16px 14px',
          borderTop: '1px solid #1e293b',
          display: 'flex',
          alignItems: 'center',
          justifyContent: effectiveCollapsed ? 'center' : 'space-between',
          gap: 10,
          backgroundColor: 'rgba(15, 23, 42, 0.5)',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <Avatar
            style={{
              background: 'linear-gradient(135deg, #10b981 0%, #3b82f6 100%)',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: 13,
              flexShrink: 0,
            }}
          >
            {userInitials}
          </Avatar>
          {!effectiveCollapsed && (
            <div style={{ overflow: 'hidden', lineHeight: 1.2 }}>
              <div style={{ color: '#f8fafc', fontSize: 13, fontWeight: 600, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                {user?.fullName || 'Quản trị viên'}
              </div>
              <Tag color="success" style={{ margin: '4px 0 0 0', fontSize: 10, padding: '0 6px', borderRadius: 4, lineHeight: '16px' }}>
                Admin
              </Tag>
            </div>
          )}
        </div>

        {!effectiveCollapsed && (
          <Tooltip title="Đăng xuất">
            <Button
              type="text"
              size="small"
              icon={<LogoutOutlined style={{ color: '#94a3b8', fontSize: 15 }} />}
              onClick={handleLogout}
              style={{ color: '#94a3b8', borderRadius: 6 }}
            />
          </Tooltip>
        )}
      </div>
    </div>
  );

  return (
    <Layout style={{ minHeight: '100vh', background: isDark ? '#090d16' : '#f8fafc' }}>
      {/* Desktop Sider */}
      {!isMobile && (
        <Sider
          collapsible
          collapsed={collapsed}
          onCollapse={(value) => setCollapsed(value)}
          trigger={null}
          width={260}
          collapsedWidth={80}
          theme="dark"
          style={{
            overflow: 'hidden',
            height: '100vh',
            position: 'fixed',
            left: 0,
            top: 0,
            bottom: 0,
            zIndex: 100,
            backgroundColor: '#090d16',
            borderRight: '1px solid #1e293b',
          }}
        >
          {sidebarContent}
        </Sider>
      )}

      {/* Mobile Drawer */}
      {isMobile && (
        <Drawer
          placement="left"
          open={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
          closable={false}
          width={260}
          styles={{ body: { padding: 0, backgroundColor: '#090d16' } }}
        >
          {sidebarContent}
        </Drawer>
      )}

      {/* Main Layout Area */}
      <Layout
        style={{
          marginLeft: isMobile ? 0 : collapsed ? 80 : 260,
          transition: 'margin-left 0.2s',
          minHeight: '100vh',
          background: isDark ? '#090d16' : '#f8fafc',
        }}
      >
        {/* Sticky Header */}
        <Header
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 90,
            width: '100%',
            height: 64,
            padding: isMobile ? '0 12px' : '0 24px',
            background: isDark ? '#0f172a' : '#ffffff',
            borderBottom: isDark ? '1px solid #1e293b' : '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            boxShadow: isDark ? '0 1px 3px rgba(0, 0, 0, 0.2)' : '0 1px 3px rgba(0, 0, 0, 0.02)',
          }}
        >
          {/* Left Header Tools */}
          <Space orientation="horizontal" size={isMobile ? 8 : 16} align="center">
            <Button
              type="text"
              aria-label="Mở menu"
              icon={isMobile ? <MenuUnfoldOutlined /> : collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => (isMobile ? setMobileMenuOpen(true) : setCollapsed(!collapsed))}
              style={{
                fontSize: 16,
                width: 38,
                height: 38,
                borderRadius: 8,
                color: isDark ? '#94a3b8' : '#475569',
              }}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {!isMobile && (
                <>
                  <span style={{ color: isDark ? '#64748b' : '#94a3b8', fontSize: 13 }}>Hệ thống Quản lý</span>
                  <span style={{ color: isDark ? '#334155' : '#cbd5e1' }}>/</span>
                </>
              )}
              <span style={{ color: isDark ? '#f8fafc' : '#0f172a', fontWeight: 600, fontSize: isMobile ? 13.5 : 14 }}>
                {selectedKey.toUpperCase()}
              </span>
            </div>
          </Space>

          {/* Right Header Tools */}
          <Space orientation="horizontal" size={isMobile ? 6 : 16} align="center">
            <Tooltip title="Mở trang mua sắm phía khách hàng">
              <Button
                type="default"
                icon={<EyeOutlined />}
                onClick={() => navigate('/')}
                aria-label="Xem Storefront"
                style={{
                  borderRadius: 8,
                  borderColor: isDark ? '#334155' : '#e2e8f0',
                  color: isDark ? '#cbd5e1' : '#334155',
                  backgroundColor: isDark ? '#1e293b' : '#ffffff',
                  fontWeight: 500,
                  fontSize: 13,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                {!isMobile && 'Storefront'}
              </Button>
            </Tooltip>

            <Tooltip title={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}>
              <Button
                type="text"
                aria-label="Toggle theme"
                icon={isDark ? <SunOutlined style={{ color: '#fbbf24', fontSize: 16 }} /> : <MoonOutlined style={{ color: '#64748b', fontSize: 16 }} />}
                onClick={toggleTheme}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              />
            </Tooltip>

            <NotificationBell />

            <Dropdown menu={{ items: profileMenuItems }} placement="bottomRight" trigger={['click']}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  cursor: 'pointer',
                  padding: '4px 6px',
                  borderRadius: 8,
                }}
              >
                <Avatar
                  style={{
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: 12,
                    width: 32,
                    height: 32,
                    lineHeight: '32px',
                  }}
                >
                  {userInitials}
                </Avatar>
                {!isMobile && <DownOutlined style={{ fontSize: 10, color: '#94a3b8' }} />}
              </div>
            </Dropdown>
          </Space>
        </Header>

        {/* Dynamic Content (single source of page padding; zero on POS route) */}
        <Content
          style={{
            margin: 0,
            padding: isPosRoute ? 0 : isMobile ? '12px' : '24px',
            minHeight: 'calc(100vh - 64px)',
            background: isDark ? '#090d16' : '#f8fafc',
          }}
        >
          <Outlet />
        </Content>
      </Layout>
      <ConfirmModal
        open={logoutConfirmOpen}
        title="Xác nhận đăng xuất?"
        description="Bạn sẽ cần đăng nhập lại để tiếp tục làm việc."
        okText="Đăng xuất"
        danger
        onConfirm={confirmLogout}
        onCancel={() => setLogoutConfirmOpen(false)}
      />
    </Layout>
  );
};

export default AdminLayout;
