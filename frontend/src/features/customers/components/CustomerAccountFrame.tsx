import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ConfirmModal } from '../../../components/common';
import { Breadcrumb, Avatar, Tag, Grid } from 'antd';
import {
  UserOutlined,
  EnvironmentOutlined,
  ShoppingOutlined,
  LogoutOutlined,
  CrownOutlined,
} from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { logout } from '../../auth/authSlice';
import { useLogoutMutation } from '../../auth/authApi';
import { STOREFRONT_COLORS } from '../../../components/storefront/tokens';
import { useTheme } from '../../../context/ThemeContext';

const { useBreakpoint } = Grid;

interface CustomerAccountFrameProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export const CustomerAccountFrame: React.FC<CustomerAccountFrameProps> = ({
  title,
  subtitle,
  children,
}) => {
  const { isDark } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const screens = useBreakpoint();
  const isMobile = screens.md === false;

  const { user, refreshToken } = useAppSelector((state) => state.auth);
  const [logoutApi] = useLogoutMutation();
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const handleLogout = () => {
    setLogoutConfirmOpen(true);
  };

  const confirmLogout = async () => {
    setLogoutConfirmOpen(false);
    try {
      await logoutApi({ refreshToken }).unwrap();
    } catch {
      // Ignore network errors
    } finally {
      dispatch(logout());
      navigate('/login');
    }
  };

  const navItems = [
    {
      key: '/profile',
      label: 'Hồ sơ cá nhân',
      icon: <UserOutlined />,
      path: '/profile',
    },
    {
      key: '/addresses',
      label: 'Sổ địa chỉ nhận hàng',
      icon: <EnvironmentOutlined />,
      path: '/addresses',
    },
    {
      key: '/orders',
      label: 'Đơn mua của tôi',
      icon: <ShoppingOutlined />,
      path: '/orders',
    },
  ];

  const userInitials = (user?.fullName || 'KH')
    .trim()
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div style={{ minHeight: '100vh', backgroundColor: isDark ? '#0f172a' : '#faf8f5', paddingBottom: 80 }}>
      {/* 1. Breadcrumbs */}
      <div
        style={{
          backgroundColor: isDark ? '#090d16' : '#f4eee4',
          borderBottom: isDark ? '1px solid #1e293b' : '1px solid #ece7dd',
          padding: '16px 24px',
        }}
      >
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <Breadcrumb
            separator=">"
            items={[
              { title: <Link to="/" style={{ color: STOREFRONT_COLORS.primary, fontWeight: 600 }}>Trang chủ</Link> },
              { title: <span style={{ color: isDark ? '#94a3b8' : '#777777' }}>Tài khoản khách hàng</span> },
              { title: <span style={{ fontWeight: 700, color: isDark ? '#f8fafc' : '#222222' }}>{title}</span> },
            ]}
          />
        </div>
      </div>

      <div style={{ maxWidth: 1200, margin: '36px auto 0', padding: '0 24px' }}>
        {/* 2. Top Account Summary Card */}
        <div
          style={{
            backgroundColor: isDark ? '#1e293b' : '#ffffff',
            borderRadius: 16,
            padding: isMobile ? '20px 16px' : '24px 32px',
            border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
            boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 16,
            marginBottom: 28,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <Avatar
              size={60}
              style={{
                backgroundColor: STOREFRONT_COLORS.primary,
                color: '#ffffff',
                fontSize: 20,
                fontWeight: 800,
              }}
            >
              {userInitials}
            </Avatar>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h2
                  style={{
                    fontFamily: "'Playfair Display', Georgia, serif",
                    fontSize: isMobile ? 18 : 22,
                    fontWeight: 900,
                    margin: 0,
                    color: isDark ? '#ffffff' : '#222222',
                  }}
                >
                  {user?.fullName || 'Khách hàng thân thiết'}
                </h2>
                <Tag
                  icon={<CrownOutlined />}
                  color="gold"
                  style={{ fontWeight: 700, borderRadius: 10, padding: '2px 8px' }}
                >
                  Hội Viên Xanh
                </Tag>
              </div>
              <div style={{ fontSize: 13, color: isDark ? '#94a3b8' : '#777777', marginTop: 4 }}>
                {user?.email}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 20 }}>
            <div style={{ textAlign: 'center', padding: '0 12px', borderRight: isDark ? '1px solid #334155' : '1px solid #f0ede6' }}>
              <div style={{ fontSize: 12, color: isDark ? '#94a3b8' : '#777777' }}>Ưu đãi Freeship</div>
              <strong style={{ fontSize: 16, color: STOREFRONT_COLORS.primary }}>Miễn phí 2H</strong>
            </div>
            <div style={{ textAlign: 'center', padding: '0 12px' }}>
              <div style={{ fontSize: 12, color: isDark ? '#94a3b8' : '#777777' }}>Điểm tích lũy</div>
              <strong style={{ fontSize: 16, color: STOREFRONT_COLORS.secondary }}>350 Xu</strong>
            </div>
          </div>
        </div>

        {/* 3. Main 2-Column: Left Nav + Right Content */}
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '260px 1fr', gap: 28, alignItems: 'start' }}>
          {/* Left Navigation Sidebar */}
          <aside
            style={{
              backgroundColor: isDark ? '#1e293b' : '#ffffff',
              borderRadius: 14,
              padding: '16px 12px',
              border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
              boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.key}
                  to={item.path}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '10px 14px',
                    borderRadius: 8,
                    textDecoration: 'none',
                    fontSize: 14,
                    fontWeight: isActive ? 700 : 500,
                    color: isActive
                      ? STOREFRONT_COLORS.primary
                      : isDark
                      ? '#cbd5e1'
                      : '#444444',
                    backgroundColor: isActive
                      ? isDark
                        ? '#334155'
                        : '#fcedea'
                      : 'transparent',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <span style={{ fontSize: 16, color: isActive ? STOREFRONT_COLORS.primary : 'inherit' }}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <div style={{ height: 1, backgroundColor: isDark ? '#334155' : '#f0ede6', margin: '8px 0' }} />

            <button
              onClick={handleLogout}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '10px 14px',
                borderRadius: 8,
                border: 'none',
                backgroundColor: 'transparent',
                width: '100%',
                textAlign: 'left',
                fontSize: 14,
                fontWeight: 600,
                color: '#eb001b',
                cursor: 'pointer',
                transition: 'background 0.2s ease',
              }}
            >
              <LogoutOutlined style={{ fontSize: 16 }} />
              <span>Đăng xuất</span>
            </button>
          </aside>

          {/* Right Main Content */}
          <main
            style={{
              backgroundColor: isDark ? '#1e293b' : '#ffffff',
              borderRadius: 14,
              padding: isMobile ? '20px 16px' : '32px 32px',
              border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
              boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
              minWidth: 0,
            }}
          >
            <div style={{ marginBottom: 24, paddingBottom: 16, borderBottom: isDark ? '1px solid #334155' : '1px solid #f0ede6' }}>
              <h2
                style={{
                  fontFamily: "'Playfair Display', Georgia, serif",
                  fontSize: 22,
                  fontWeight: 900,
                  margin: '0 0 4px',
                  color: isDark ? '#ffffff' : '#222222',
                }}
              >
                {title}
              </h2>
              {subtitle && (
                <p style={{ margin: 0, fontSize: 13.5, color: isDark ? '#94a3b8' : '#666666' }}>
                  {subtitle}
                </p>
              )}
            </div>

            {children}
          </main>
        </div>
      </div>
      <ConfirmModal
        open={logoutConfirmOpen}
        title="Xác nhận đăng xuất?"
        description="Bạn có chắc chắn muốn thoát khỏi tài khoản hiện tại?"
        okText="Đăng xuất"
        danger
        onConfirm={confirmLogout}
        onCancel={() => setLogoutConfirmOpen(false)}
      />
    </div>
  );
};

export default CustomerAccountFrame;
