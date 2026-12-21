import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ConfirmModal } from '../../../components/common';
import { Breadcrumb, Avatar, Grid } from 'antd';
import {
  UserOutlined,
  EnvironmentOutlined,
  ShoppingOutlined,
  LogoutOutlined,
} from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { clearSessionState } from '../../../store/api';
import { useLogoutMutation } from '../../auth/authApi';
import { STOREFRONT_COLORS, STOREFRONT_FONTS } from '../../../components/storefront/tokens';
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
      clearSessionState(dispatch);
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

  const surfaceBg = isDark ? STOREFRONT_COLORS.darkCardBg : '#ffffff';
  const borderCol = isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight;
  const textMain = isDark ? '#f8fafc' : STOREFRONT_COLORS.textDark;
  const textMuted = isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted;

  return (
    <div style={{ minHeight: '100vh', backgroundColor: isDark ? STOREFRONT_COLORS.darkBg : STOREFRONT_COLORS.bgLight, paddingBottom: 60 }}>
      {/* 1. Breadcrumbs */}
      <div
        style={{
          backgroundColor: surfaceBg,
          borderBottom: `1px solid ${borderCol}`,
          padding: '16px 24px',
        }}
      >
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <Breadcrumb
            separator=">"
            items={[
              { title: <Link to="/" style={{ color: STOREFRONT_COLORS.primary, fontWeight: 600 }}>Trang chủ</Link> },
              { title: <span style={{ color: textMuted }}>Tài khoản</span> },
              { title: <span style={{ fontWeight: 700, color: textMain }}>{title}</span> },
            ]}
          />
        </div>
      </div>

      <div style={{ maxWidth: 1200, margin: '28px auto 0', padding: '0 24px' }}>
        {/* 2. Top Account Summary Card */}
        <div
          style={{
            backgroundColor: surfaceBg,
            borderRadius: 12,
            padding: isMobile ? '18px 16px' : '22px 28px',
            border: `1px solid ${borderCol}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 16,
            marginBottom: 24,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <Avatar
              size={56}
              style={{
                backgroundColor: STOREFRONT_COLORS.primary,
                color: '#ffffff',
                fontSize: 18,
                fontWeight: 800,
              }}
            >
              {userInitials}
            </Avatar>
            <div>
              <h2
                style={{
                  fontFamily: STOREFRONT_FONTS.sans,
                  fontSize: isMobile ? 18 : 20,
                  fontWeight: 800,
                  margin: 0,
                  color: textMain,
                }}
              >
                {user?.fullName || 'Khách hàng'}
              </h2>
              <div style={{ fontSize: 13, color: textMuted, marginTop: 2 }}>
                {user?.email}
              </div>
            </div>
          </div>
        </div>

        {/* 3. Main 2-Column: Left Nav + Right Content */}
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '250px 1fr', gap: 24, alignItems: 'start' }}>
          <aside
            style={{
              backgroundColor: surfaceBg,
              borderRadius: 12,
              padding: '12px',
              border: `1px solid ${borderCol}`,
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
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 8,
                    textDecoration: 'none',
                    fontSize: 14,
                    fontWeight: isActive ? 700 : 500,
                    color: isActive ? STOREFRONT_COLORS.primary : textMain,
                    backgroundColor: isActive
                      ? isDark
                        ? 'rgba(13, 148, 104, 0.16)'
                        : '#ecfdf5'
                      : 'transparent',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <span style={{ fontSize: 16, color: isActive ? STOREFRONT_COLORS.primary : textMuted }}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <div style={{ height: 1, backgroundColor: borderCol, margin: '8px 0' }} />

            <button
              type="button"
              onClick={handleLogout}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 12px',
                borderRadius: 8,
                border: 'none',
                backgroundColor: 'transparent',
                width: '100%',
                textAlign: 'left',
                fontSize: 14,
                fontWeight: 600,
                color: '#dc2626',
                cursor: 'pointer',
              }}
            >
              <LogoutOutlined style={{ fontSize: 16 }} />
              <span>Đăng xuất</span>
            </button>
          </aside>

          <main
            style={{
              backgroundColor: surfaceBg,
              borderRadius: 12,
              padding: isMobile ? '18px 16px' : '28px',
              border: `1px solid ${borderCol}`,
              minWidth: 0,
            }}
          >
            <div style={{ marginBottom: 20, paddingBottom: 14, borderBottom: `1px solid ${borderCol}` }}>
              <h2
                style={{
                  fontFamily: STOREFRONT_FONTS.sans,
                  fontSize: 20,
                  fontWeight: 800,
                  margin: '0 0 4px',
                  color: textMain,
                }}
              >
                {title}
              </h2>
              {subtitle && (
                <p style={{ margin: 0, fontSize: 13.5, color: textMuted }}>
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
