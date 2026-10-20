import React, { useMemo } from 'react';
import { Layout, Menu, Button, Avatar, Dropdown, Space, Tooltip } from 'antd';
import type { MenuProps } from 'antd';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  DashboardOutlined,
  LogoutOutlined,
  UserOutlined,
  HomeOutlined,
  EnvironmentOutlined,
  DownOutlined,
  SunOutlined,
  MoonOutlined,
} from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { logout } from '../features/auth/authSlice';
import { useLogoutMutation } from '../features/auth/authApi';
import { useTheme } from '../context/ThemeContext';
import NotificationBell from '../components/NotificationBell';

const { Header, Content, Footer } = Layout;

type MenuItem = Required<MenuProps>['items'][number];

const CustomerLayout: React.FC = () => {
  const { isDark, toggleTheme } = useTheme();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, refreshToken } = useAppSelector((state) => state.auth);
  const [logoutApi] = useLogoutMutation();

  const handleLogout = async () => {
    try {
      await logoutApi({ refreshToken }).unwrap();
    } catch {
      // Ignore network errors during logout
    } finally {
      dispatch(logout());
      navigate('/login');
    }
  };

  const selectedKey = useMemo(() => {
    const path = location.pathname;
    if (path === '/') return 'home';
    if (path.startsWith('/products')) return 'products';
    if (path.startsWith('/orders')) return 'orders';
    if (path.startsWith('/profile')) return 'profile';
    if (path.startsWith('/addresses')) return 'addresses';
    return 'home';
  }, [location.pathname]);

  const navMenuItems: MenuItem[] = [
    {
      key: 'home',
      icon: <HomeOutlined />,
      label: <Link to="/">Trang chủ</Link>,
    },
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: <Link to="/profile">Hồ sơ của tôi</Link>,
    },
    {
      key: 'addresses',
      icon: <EnvironmentOutlined />,
      label: <Link to="/addresses">Sổ địa chỉ</Link>,
    },
  ];

  const userInitials = useMemo(() => {
    if (!user?.fullName) return 'CU';
    const parts = user.fullName.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return user.fullName.slice(0, 2).toUpperCase();
  }, [user?.fullName]);

  const profileMenuItems: MenuProps['items'] = [
    {
      key: 'user-info',
      disabled: true,
      label: (
        <div style={{ padding: '4px 0', cursor: 'default' }}>
          <div style={{ fontWeight: 600, color: '#1e293b' }}>{user?.fullName || 'Khách hàng'}</div>
          <div style={{ fontSize: 12, color: '#64748b' }}>{user?.email}</div>
        </div>
      ),
    },
    { type: 'divider' },
    ...(user?.roles?.includes('Admin')
      ? [
          {
            key: 'admin-console',
            icon: <DashboardOutlined style={{ color: '#10b981' }} />,
            label: <Link to="/admin">Trang Quản trị Admin</Link>,
          },
          { type: 'divider' as const },
        ]
      : []),
    ...(user?.roles?.includes('Staff')
      ? [
          {
            key: 'staff-console',
            icon: <DashboardOutlined style={{ color: '#0284c7' }} />,
            label: <Link to="/staff">Trang Vận hành Staff</Link>,
          },
          { type: 'divider' as const },
        ]
      : []),
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: <Link to="/profile">Hồ sơ cá nhân</Link>,
    },
    {
      key: 'addresses',
      icon: <EnvironmentOutlined />,
      label: <Link to="/addresses">Sổ địa chỉ</Link>,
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

  return (
    <Layout style={{ minHeight: '100vh', background: isDark ? '#090d16' : '#f8fafc' }}>
      <Header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 90,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: isDark ? '#0f172a' : '#ffffff',
          borderBottom: isDark ? '1px solid #1e293b' : '1px solid #e2e8f0',
          padding: '0 32px',
          height: 64,
          boxShadow: isDark ? '0 1px 3px rgba(0, 0, 0, 0.2)' : '0 1px 3px rgba(0, 0, 0, 0.02)',
        }}
      >
        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M2 12L12 17L22 12M2 7L12 12L22 7M12 2L2 7L12 12L22 7Z" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <span style={{ fontSize: 18, fontWeight: 800, color: isDark ? '#f8fafc' : '#0f172a', letterSpacing: '-0.4px' }}>
              StockFlow <span style={{ color: '#10b981', fontSize: 13, fontWeight: 600 }}>Store</span>
            </span>
          </Link>

          <Menu
            mode="horizontal"
            selectedKeys={[selectedKey]}
            items={navMenuItems}
            style={{
              borderBottom: 'none',
              fontSize: 14,
              fontWeight: 500,
              minWidth: 320,
              backgroundColor: 'transparent',
            }}
          />
        </div>

        {/* Right tools */}
        <Space size={16} align="center">
          {user?.roles?.includes('Admin') && (
            <Button
              type="primary"
              size="small"
              icon={<DashboardOutlined />}
              onClick={() => navigate('/admin')}
              style={{
                borderRadius: 6,
                backgroundColor: isDark ? '#1e293b' : '#0f172a',
                borderColor: isDark ? '#334155' : '#0f172a',
                fontWeight: 600,
                fontSize: 12,
              }}
            >
              Vào Admin Console
            </Button>
          )}

          {user?.roles?.includes('Staff') && !user?.roles?.includes('Admin') && (
            <Button
              type="primary"
              size="small"
              icon={<DashboardOutlined />}
              onClick={() => navigate('/staff')}
              style={{
                borderRadius: 6,
                backgroundColor: '#0284c7',
                borderColor: '#0284c7',
                fontWeight: 600,
                fontSize: 12,
              }}
            >
              Vào Staff Console
            </Button>
          )}

          {/* Theme Toggle */}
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
                gap: 8,
                cursor: 'pointer',
                padding: '4px 8px',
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
              <span style={{ fontSize: 13, fontWeight: 600, color: isDark ? '#f8fafc' : '#1e293b' }}>
                {user?.fullName}
              </span>
              <DownOutlined style={{ fontSize: 10, color: '#94a3b8' }} />
            </div>
          </Dropdown>
        </Space>
      </Header>

      <Content style={{ padding: '32px 48px', minHeight: 'calc(100vh - 128px)', background: isDark ? '#090d16' : '#f8fafc' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <Outlet />
        </div>
      </Content>

      <Footer style={{ textAlign: 'center', color: '#64748b', fontSize: 13, background: isDark ? '#0f172a' : '#ffffff', borderTop: isDark ? '1px solid #1e293b' : '1px solid #e2e8f0' }}>
        StockFlow Supply Operating System ©{new Date().getFullYear()} — High Performance Inventory & Commerce.
      </Footer>
    </Layout>
  );
};

export default CustomerLayout;
