import React, { useState, useEffect } from 'react';
import { Layout, Avatar, Dropdown, Tooltip, Badge, Drawer, Button, Grid } from 'antd';
import type { MenuProps } from 'antd';
import { Outlet, Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import {
  DashboardOutlined,
  LogoutOutlined,
  UserOutlined,
  EnvironmentOutlined,
  SunOutlined,
  MoonOutlined,
  ShoppingCartOutlined,
  ShoppingOutlined,
  SearchOutlined,
  PhoneOutlined,
  HeartOutlined,
  HeartFilled,
  VerticalAlignTopOutlined,
  MenuOutlined,
  SmileOutlined,
  HomeOutlined,
  ReadOutlined,
  TagOutlined,
} from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { clearSessionState } from '../store/api';
import { useLogoutMutation } from '../features/auth/authApi';
import { setCartDrawerOpen } from '../features/cart/cartSlice';
import { selectWishlistCount } from '../features/wishlist/wishlistSlice';
import CartDrawer from '../features/cart/components/CartDrawer';
import CheckoutModal from '../features/cart/components/CheckoutModal';
import { useTheme } from '../context/ThemeContext';
import { FlyToCartProvider } from '../context/FlyToCartContext';
import NotificationBell from '../components/NotificationBell';
import { STOREFRONT_COLORS, STOREFRONT_FONTS } from '../components/storefront/tokens';

const { Content, Footer } = Layout;

const StockFlowLogoMark: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: Math.round(size * 0.26),
      backgroundColor: STOREFRONT_COLORS.primary,
      color: '#ffffff',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    }}
  >
    <svg
      width={Math.round(size * 0.58)}
      height={Math.round(size * 0.58)}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  </div>
);

const CustomerLayoutContent: React.FC = () => {
  const { isDark, toggleTheme } = useTheme();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, refreshToken } = useAppSelector((state) => state.auth);
  const cartItems = useAppSelector((state) => state.cart.items);
  const wishlistCount = useAppSelector(selectWishlistCount);
  const [logoutApi] = useLogoutMutation();

  const [searchInput, setSearchInput] = useState(searchParams.get('q') || searchParams.get('search') || '');
  const [showScrollTop, setShowScrollTop] = useState(false);

  const screens = Grid.useBreakpoint();
  const isMobile = screens.md === false;
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const totalCartQuantity = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    const handleScroll = () => setShowScrollTop(window.scrollY > 300);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = searchInput.trim();
    if (location.pathname === '/shop') {
      if (query) {
        setSearchParams({ q: query });
      } else {
        setSearchParams({});
      }
    } else if (query) {
      navigate(`/shop?q=${encodeURIComponent(query)}`);
    } else {
      navigate('/shop');
    }
    if (isMobile) {
      setMobileSearchOpen(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutApi({ refreshToken }).unwrap();
    } catch {
      // Ignore network errors during logout
    } finally {
      clearSessionState(dispatch);
      navigate('/login');
    }
  };

  const userInitials = (() => {
    if (!user?.fullName) return 'KH';
    const parts = user.fullName.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return user.fullName.slice(0, 2).toUpperCase();
  })();

  const isNavActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  const iconButtonStyle: React.CSSProperties = {
    background: 'none',
    border: 'none',
    padding: 4,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: isDark ? '#f1f5f9' : STOREFRONT_COLORS.textDark,
    borderRadius: 8,
  };

  const profileMenuItems: MenuProps['items'] = user
    ? [
        {
          key: 'user-info',
          disabled: true,
          label: (
            <div style={{ padding: '4px 0', cursor: 'default' }}>
              <div style={{ fontWeight: 600, color: isDark ? '#f8fafc' : STOREFRONT_COLORS.textDark }}>
                {user?.fullName || 'Khách hàng'}
              </div>
              <div style={{ fontSize: 12, color: isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted }}>
                {user?.email}
              </div>
            </div>
          ),
        },
        { type: 'divider' },
        ...(user?.roles?.includes('Admin')
          ? [
              {
                key: 'admin-console',
                icon: <DashboardOutlined style={{ color: STOREFRONT_COLORS.primary }} />,
                label: <Link to="/admin">Trang Quản trị Admin</Link>,
              },
              { type: 'divider' as const },
            ]
          : []),
        ...(user?.roles?.includes('Staff')
          ? [
              {
                key: 'staff-console',
                icon: <DashboardOutlined style={{ color: STOREFRONT_COLORS.secondary }} />,
                label: <Link to="/staff">Cổng Vận hành Staff</Link>,
              },
              { type: 'divider' as const },
            ]
          : []),
        {
          key: 'wishlist',
          icon: <HeartOutlined style={{ color: '#ef4444' }} />,
          label: <Link to="/wishlist">Sản phẩm yêu thích {wishlistCount > 0 ? `(${wishlistCount})` : ''}</Link>,
        },
        {
          key: 'my-orders',
          icon: <ShoppingOutlined />,
          label: <Link to="/orders">Đơn mua của tôi</Link>,
        },
        {
          key: 'profile',
          icon: <UserOutlined />,
          label: <Link to="/profile">Hồ sơ cá nhân</Link>,
        },
        {
          key: 'addresses',
          icon: <EnvironmentOutlined />,
          label: <Link to="/addresses">Sổ địa chỉ nhận hàng</Link>,
        },
        { type: 'divider' },
        {
          key: 'logout',
          icon: <LogoutOutlined style={{ color: '#dc2626' }} />,
          label: <span style={{ color: '#dc2626', fontWeight: 500 }}>Đăng xuất</span>,
          onClick: handleLogout,
        },
      ]
    : [
        {
          key: 'login',
          icon: <UserOutlined style={{ color: STOREFRONT_COLORS.primary }} />,
          label: <Link to="/login" style={{ fontWeight: 600 }}>Đăng nhập</Link>,
        },
        {
          key: 'register',
          icon: <UserOutlined />,
          label: <Link to="/register">Tạo tài khoản mới</Link>,
        },
      ];

  const desktopNavItems = [
    { to: '/', label: 'Trang chủ' },
    { to: '/shop', label: 'Sản phẩm' },
    { to: '/blogs', label: 'Cẩm nang' },
    { to: '/about', label: 'Giới thiệu' },
    { to: '/contact', label: 'Liên hệ' },
  ];

  const surfaceColor = isDark ? STOREFRONT_COLORS.darkCardBg : '#ffffff';
  const borderColor = isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight;
  const mutedText = isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted;
  const mainText = isDark ? '#f8fafc' : STOREFRONT_COLORS.textDark;

  return (
    <Layout
      style={{
        minHeight: '100vh',
        background: isDark ? STOREFRONT_COLORS.darkBg : STOREFRONT_COLORS.bgLight,
        color: mainText,
        fontFamily: STOREFRONT_FONTS.sans,
      }}
    >
      {/* ==========================================================
          1. MAIN HEADER (Responsive)
         ========================================================== */}
      <header
        style={{
          backgroundColor: surfaceColor,
          borderBottom: `1px solid ${borderColor}`,
          padding: isMobile ? '12px 16px' : '14px 24px',
          position: 'sticky',
          top: 0,
          zIndex: 100,
        }}
      >
        {isMobile ? (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Button
                  type="text"
                  icon={<MenuOutlined style={{ fontSize: 19, color: mainText }} />}
                  onClick={() => setMobileDrawerOpen(true)}
                  aria-label="Mở menu điều hướng"
                  style={{ padding: 4 }}
                />
                <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
                  <StockFlowLogoMark size={28} />
                  <span style={{ fontSize: 20, fontWeight: 800, color: mainText, letterSpacing: '-0.02em' }}>
                    StockFlow
                  </span>
                </Link>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Button
                  type="text"
                  icon={<SearchOutlined style={{ fontSize: 18, color: mainText }} />}
                  onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
                  aria-label="Tìm kiếm sản phẩm"
                  style={{ padding: 4 }}
                />

                <Tooltip title={isDark ? 'Chế độ Sáng' : 'Chế độ Tối'}>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    style={{ ...iconButtonStyle, color: isDark ? '#fbbf24' : mutedText, fontSize: 16 }}
                    aria-label="Đổi giao diện sáng tối"
                  >
                    {isDark ? <SunOutlined /> : <MoonOutlined />}
                  </button>
                </Tooltip>

                <button
                  type="button"
                  onClick={() => dispatch(setCartDrawerOpen(true))}
                  style={iconButtonStyle}
                  aria-label={`Mở giỏ hàng (${totalCartQuantity} sản phẩm)`}
                >
                  <Badge count={totalCartQuantity} size="small" color={STOREFRONT_COLORS.primary}>
                    <ShoppingCartOutlined style={{ fontSize: 20, color: mainText }} />
                  </Badge>
                </button>

                {user ? (
                  <Dropdown menu={{ items: profileMenuItems }} placement="bottomRight" arrow trigger={['click']}>
                    <button type="button" style={iconButtonStyle} aria-label="Tài khoản">
                      <Avatar
                        style={{
                          backgroundColor: STOREFRONT_COLORS.primary,
                          color: '#ffffff',
                          fontSize: 11,
                          fontWeight: 700,
                          width: 28,
                          height: 28,
                          lineHeight: '28px',
                        }}
                      >
                        {userInitials}
                      </Avatar>
                    </button>
                  </Dropdown>
                ) : (
                  <Link
                    to="/login"
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: STOREFRONT_COLORS.primary,
                      textDecoration: 'none',
                      padding: '4px 10px',
                      border: `1px solid ${STOREFRONT_COLORS.primary}`,
                      borderRadius: 8,
                    }}
                  >
                    Đăng nhập
                  </Link>
                )}
              </div>
            </div>

            {mobileSearchOpen && (
              <form
                onSubmit={handleSearchSubmit}
                style={{
                  marginTop: 10,
                  display: 'flex',
                  alignItems: 'center',
                  backgroundColor: isDark ? '#0f172a' : STOREFRONT_COLORS.bgLight,
                  border: `1px solid ${borderColor}`,
                  borderRadius: 10,
                  overflow: 'hidden',
                  padding: '2px 4px 2px 12px',
                  height: 40,
                }}
              >
                <input
                  type="text"
                  placeholder="Tìm sản phẩm, sữa, đồ uống, gia vị..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  autoFocus
                  style={{
                    flex: 1,
                    border: 'none',
                    outline: 'none',
                    backgroundColor: 'transparent',
                    fontSize: 13.5,
                    color: mainText,
                  }}
                />
                <button
                  type="submit"
                  aria-label="Tìm kiếm"
                  style={{
                    backgroundColor: STOREFRONT_COLORS.primary,
                    color: '#ffffff',
                    border: 'none',
                    width: 34,
                    height: 32,
                    borderRadius: 8,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <SearchOutlined style={{ fontSize: 14 }} />
                </button>
              </form>
            )}
          </div>
        ) : (
          <div style={{ maxWidth: 1320, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Top Row: Logo + Search + Action Icons */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24 }}>
              <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', flexShrink: 0 }}>
                <StockFlowLogoMark size={36} />
                <div>
                  <span
                    style={{
                      fontSize: 22,
                      fontWeight: 800,
                      letterSpacing: '-0.02em',
                      color: mainText,
                      lineHeight: 1.05,
                      display: 'block',
                    }}
                  >
                    StockFlow
                  </span>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 600,
                      color: mutedText,
                      letterSpacing: '0.1em',
                      display: 'block',
                    }}
                  >
                    SIÊU THỊ MINI
                  </span>
                </div>
              </Link>

              <form
                onSubmit={handleSearchSubmit}
                style={{
                  flex: 1,
                  maxWidth: 540,
                  display: 'flex',
                  alignItems: 'center',
                  backgroundColor: isDark ? '#0f172a' : STOREFRONT_COLORS.bgLight,
                  border: `1px solid ${borderColor}`,
                  borderRadius: 10,
                  overflow: 'hidden',
                  padding: '2px 4px 2px 14px',
                  height: 42,
                }}
              >
                <input
                  type="text"
                  placeholder="Tìm kiếm thực phẩm, sữa, đồ uống, gia vị..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  style={{
                    flex: 1,
                    border: 'none',
                    outline: 'none',
                    backgroundColor: 'transparent',
                    fontSize: 14,
                    color: mainText,
                    padding: '6px 4px',
                  }}
                />
                <button
                  type="submit"
                  aria-label="Tìm kiếm"
                  style={{
                    backgroundColor: STOREFRONT_COLORS.primary,
                    color: '#ffffff',
                    border: 'none',
                    height: 34,
                    padding: '0 16px',
                    borderRadius: 8,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <SearchOutlined style={{ fontSize: 14 }} />
                  <span>Tìm</span>
                </button>
              </form>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
                <Tooltip title={isDark ? 'Chế độ Sáng' : 'Chế độ Tối'}>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    style={{ ...iconButtonStyle, color: isDark ? '#fbbf24' : mutedText, fontSize: 17, width: 34, height: 34 }}
                    aria-label="Đổi giao diện"
                  >
                    {isDark ? <SunOutlined /> : <MoonOutlined />}
                  </button>
                </Tooltip>

                <NotificationBell />

                <Link
                  to="/wishlist"
                  style={{
                    ...iconButtonStyle,
                    textDecoration: 'none',
                    gap: 5,
                    fontSize: 17,
                    padding: '4px 8px',
                  }}
                  aria-label={`Sản phẩm yêu thích (${wishlistCount})`}
                >
                  {wishlistCount > 0 ? <HeartFilled style={{ color: '#ef4444' }} /> : <HeartOutlined />}
                  <span style={{ fontSize: 12, fontWeight: 700, color: wishlistCount > 0 ? '#ef4444' : mutedText }}>
                    {wishlistCount}
                  </span>
                </Link>

                <button
                  id="header-cart-btn"
                  type="button"
                  onClick={() => dispatch(setCartDrawerOpen(true))}
                  style={{
                    ...iconButtonStyle,
                    padding: '6px 12px',
                    gap: 8,
                    border: `1px solid ${borderColor}`,
                    backgroundColor: isDark ? '#1e293b' : STOREFRONT_COLORS.bgLight,
                  }}
                  aria-label={`Mở giỏ hàng (${totalCartQuantity} sản phẩm)`}
                >
                  <Badge count={totalCartQuantity} size="small" color={STOREFRONT_COLORS.primary} offset={[2, -2]}>
                    <ShoppingCartOutlined style={{ fontSize: 17, color: mainText }} />
                  </Badge>
                  <span style={{ fontSize: 13, fontWeight: 600, color: mainText }}>Giỏ hàng</span>
                </button>

                <Dropdown menu={{ items: profileMenuItems }} placement="bottomRight" trigger={['click']}>
                  <button
                    type="button"
                    style={{
                      ...iconButtonStyle,
                      gap: 8,
                      padding: user ? '2px 6px' : '6px 12px',
                      border: user ? 'none' : `1px solid ${STOREFRONT_COLORS.primary}`,
                      color: user ? mainText : STOREFRONT_COLORS.primary,
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                    aria-label="Menu tài khoản"
                  >
                    {user ? (
                      <Avatar
                        style={{
                          backgroundColor: STOREFRONT_COLORS.primary,
                          color: '#ffffff',
                          fontWeight: 700,
                          fontSize: 12,
                          width: 30,
                          height: 30,
                          lineHeight: '30px',
                        }}
                      >
                        {userInitials}
                      </Avatar>
                    ) : (
                      <>
                        <UserOutlined />
                        <span>Đăng nhập</span>
                      </>
                    )}
                  </button>
                </Dropdown>
              </div>
            </div>

            {/* Secondary Row: Clean Navigation */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: 10,
                borderTop: `1px solid ${borderColor}`,
                gap: 16,
              }}
            >
              <nav aria-label="Điều hướng chính" style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
                {desktopNavItems.map((item) => {
                  const active = isNavActive(item.to);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      style={{
                        fontSize: 13.5,
                        fontWeight: active ? 700 : 500,
                        color: active ? STOREFRONT_COLORS.primary : mainText,
                        textDecoration: 'none',
                        paddingBottom: 2,
                        borderBottom: active ? `2px solid ${STOREFRONT_COLORS.primary}` : '2px solid transparent',
                      }}
                    >
                      {item.label}
                    </Link>
                  );
                })}
                {user?.roles?.includes('Admin') && (
                  <Link
                    to="/admin"
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: STOREFRONT_COLORS.primary,
                      textDecoration: 'none',
                      border: `1px solid ${STOREFRONT_COLORS.primary}`,
                      padding: '2px 10px',
                      borderRadius: 6,
                    }}
                  >
                    Quản trị Admin
                  </Link>
                )}
                {user?.roles?.includes('Staff') && !user?.roles?.includes('Admin') && (
                  <Link
                    to="/staff"
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: STOREFRONT_COLORS.secondary,
                      textDecoration: 'none',
                      border: `1px solid ${STOREFRONT_COLORS.secondary}`,
                      padding: '2px 10px',
                      borderRadius: 6,
                    }}
                  >
                    Vận hành Staff
                  </Link>
                )}
              </nav>

              <Link
                to="/shop"
                style={{
                  fontSize: 12.5,
                  color: mutedText,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <TagOutlined style={{ color: STOREFRONT_COLORS.primary }} />
                <span>
                  Nhập mã <strong style={{ color: STOREFRONT_COLORS.primary }}>CHAO2026</strong> giảm 10% đơn từ 150.000 ₫
                </span>
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* ==========================================================
          MOBILE NAVIGATION DRAWER
         ========================================================== */}
      <Drawer
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <StockFlowLogoMark size={26} />
            <span style={{ fontSize: 18, fontWeight: 800, color: mainText }}>StockFlow</span>
          </div>
        }
        placement="left"
        onClose={() => setMobileDrawerOpen(false)}
        open={mobileDrawerOpen}
        styles={{ body: { padding: '16px 20px', backgroundColor: surfaceColor } }}
        width={300}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {user ? (
            <div style={{ padding: '12px 14px', backgroundColor: isDark ? '#0f172a' : STOREFRONT_COLORS.bgLight, borderRadius: 10, border: `1px solid ${borderColor}` }}>
              <div style={{ fontWeight: 700, color: mainText }}>{user.fullName || 'Khách hàng'}</div>
              <div style={{ fontSize: 12, color: mutedText, marginBottom: 10 }}>{user.email}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Link to="/orders" onClick={() => setMobileDrawerOpen(false)} style={{ fontSize: 13, color: STOREFRONT_COLORS.primary, fontWeight: 600 }}>
                  Đơn mua của tôi
                </Link>
                <Link to="/wishlist" onClick={() => setMobileDrawerOpen(false)} style={{ fontSize: 13, color: mainText }}>
                  Sản phẩm yêu thích ({wishlistCount})
                </Link>
                <Link to="/profile" onClick={() => setMobileDrawerOpen(false)} style={{ fontSize: 13, color: mainText }}>
                  Hồ sơ cá nhân
                </Link>
                {user.roles?.includes('Admin') && (
                  <Link to="/admin" onClick={() => setMobileDrawerOpen(false)} style={{ fontSize: 13, color: STOREFRONT_COLORS.primary, fontWeight: 600 }}>
                    Trang Quản trị Admin
                  </Link>
                )}
                {user.roles?.includes('Staff') && !user.roles?.includes('Admin') && (
                  <Link to="/staff" onClick={() => setMobileDrawerOpen(false)} style={{ fontSize: 13, color: STOREFRONT_COLORS.secondary, fontWeight: 600 }}>
                    Cổng Vận hành Staff
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    handleLogout();
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    textAlign: 'left',
                    fontSize: 13,
                    color: '#dc2626',
                    fontWeight: 600,
                    cursor: 'pointer',
                    marginTop: 4,
                  }}
                >
                  Đăng xuất
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 10 }}>
              <Link
                to="/login"
                onClick={() => setMobileDrawerOpen(false)}
                style={{
                  flex: 1,
                  textAlign: 'center',
                  padding: '9px 0',
                  backgroundColor: STOREFRONT_COLORS.primary,
                  color: '#ffffff',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                Đăng nhập
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileDrawerOpen(false)}
                style={{
                  flex: 1,
                  textAlign: 'center',
                  padding: '9px 0',
                  border: `1px solid ${STOREFRONT_COLORS.primary}`,
                  color: STOREFRONT_COLORS.primary,
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                Đăng ký
              </Link>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Link
              to="/"
              onClick={() => setMobileDrawerOpen(false)}
              style={{ fontSize: 14, fontWeight: 600, color: mainText, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}
            >
              <HomeOutlined style={{ color: STOREFRONT_COLORS.primary }} /> Trang chủ
            </Link>
            <Link
              to="/shop"
              onClick={() => setMobileDrawerOpen(false)}
              style={{ fontSize: 14, fontWeight: 600, color: mainText, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}
            >
              <ShoppingOutlined style={{ color: STOREFRONT_COLORS.primary }} /> Tất cả sản phẩm
            </Link>
            <Link
              to="/blogs"
              onClick={() => setMobileDrawerOpen(false)}
              style={{ fontSize: 14, fontWeight: 600, color: mainText, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}
            >
              <ReadOutlined style={{ color: STOREFRONT_COLORS.primary }} /> Cẩm nang mua sắm
            </Link>
            <Link
              to="/about"
              onClick={() => setMobileDrawerOpen(false)}
              style={{ fontSize: 14, fontWeight: 600, color: mainText, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}
            >
              <SmileOutlined style={{ color: STOREFRONT_COLORS.primary }} /> Giới thiệu
            </Link>
            <Link
              to="/contact"
              onClick={() => setMobileDrawerOpen(false)}
              style={{ fontSize: 14, fontWeight: 600, color: mainText, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}
            >
              <PhoneOutlined style={{ color: STOREFRONT_COLORS.primary }} /> Liên hệ & Hỗ trợ
            </Link>
          </div>
        </div>
      </Drawer>

      {/* ==========================================================
          MAIN CONTENT OUTLET
         ========================================================== */}
      <Content style={{ minHeight: 'calc(100vh - 180px)' }}>
        <Outlet />
      </Content>

      {/* ==========================================================
          FOOTER (Clean 4-Column Layout)
         ========================================================== */}
      <Footer
        style={{
          backgroundColor: surfaceColor,
          color: mutedText,
          padding: '48px 24px 28px',
          borderTop: `1px solid ${borderColor}`,
          marginTop: 56,
        }}
      >
        <div
          style={{
            maxWidth: 1320,
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: 36,
            marginBottom: 36,
          }}
        >
          {/* Col 1: Brand Summary */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <StockFlowLogoMark size={30} />
              <span style={{ fontSize: 20, fontWeight: 800, color: mainText, letterSpacing: '-0.02em' }}>
                StockFlow
              </span>
            </div>
            <p style={{ fontSize: 13.5, lineHeight: 1.65, margin: 0, maxWidth: 320 }}>
              Siêu thị mini và nền tảng đặt hàng nhu yếu phẩm hàng ngày với giá niêm yết rõ ràng và hạn dùng minh bạch.
            </p>
          </div>

          {/* Col 2: Account */}
          <div>
            <h4 style={{ fontSize: 14, fontWeight: 700, color: mainText, marginBottom: 14 }}>
              Tài khoản của tôi
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, lineHeight: 2.1, fontSize: 13.5 }}>
              <li><Link to="/profile" style={{ color: 'inherit', textDecoration: 'none' }}>Hồ sơ cá nhân</Link></li>
              <li><Link to="/orders" style={{ color: 'inherit', textDecoration: 'none' }}>Lịch sử đơn hàng</Link></li>
              <li><Link to="/wishlist" style={{ color: 'inherit', textDecoration: 'none' }}>Sản phẩm yêu thích</Link></li>
              <li><Link to="/addresses" style={{ color: 'inherit', textDecoration: 'none' }}>Sổ địa chỉ nhận hàng</Link></li>
              <li>
                <button
                  type="button"
                  onClick={() => dispatch(setCartDrawerOpen(true))}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    color: 'inherit',
                    fontSize: 'inherit',
                    cursor: 'pointer',
                  }}
                >
                  Giỏ hàng
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: Store */}
          <div>
            <h4 style={{ fontSize: 14, fontWeight: 700, color: mainText, marginBottom: 14 }}>
              Mua sắm
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, lineHeight: 2.1, fontSize: 13.5 }}>
              <li><Link to="/" style={{ color: 'inherit', textDecoration: 'none' }}>Trang chủ</Link></li>
              <li><Link to="/shop" style={{ color: 'inherit', textDecoration: 'none' }}>Tất cả sản phẩm</Link></li>
              <li><Link to="/blogs" style={{ color: 'inherit', textDecoration: 'none' }}>Cẩm nang tiêu dùng</Link></li>
            </ul>
          </div>

          {/* Col 4: Info */}
          <div>
            <h4 style={{ fontSize: 14, fontWeight: 700, color: mainText, marginBottom: 14 }}>
              Thông tin & Hỗ trợ
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, lineHeight: 2.1, fontSize: 13.5 }}>
              <li><Link to="/about" style={{ color: 'inherit', textDecoration: 'none' }}>Giới thiệu StockFlow</Link></li>
              <li><Link to="/contact" style={{ color: 'inherit', textDecoration: 'none' }}>Liên hệ & Câu hỏi thường gặp</Link></li>
            </ul>
          </div>
        </div>

        <div
          style={{
            maxWidth: 1320,
            margin: '0 auto',
            paddingTop: 20,
            borderTop: `1px solid ${borderColor}`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 8,
            fontSize: 12.5,
            color: mutedText,
          }}
        >
          <span>© 2026 StockFlow — Siêu thị mini & Quản lý bán hàng</span>
          <span>Đơn vị tiền tệ: VND (₫)</span>
        </div>
      </Footer>

      {/* Scroll To Top Button */}
      {showScrollTop && (
        <button
          type="button"
          onClick={scrollToTop}
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            width: 40,
            height: 40,
            borderRadius: '50%',
            backgroundColor: surfaceColor,
            border: `1px solid ${STOREFRONT_COLORS.primary}`,
            color: STOREFRONT_COLORS.primary,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
            zIndex: 99,
          }}
          aria-label="Cuộn lên đầu trang"
        >
          <VerticalAlignTopOutlined />
        </button>
      )}

      <CartDrawer />
      <CheckoutModal />
    </Layout>
  );
};

const CustomerLayout: React.FC = () => {
  return (
    <FlyToCartProvider>
      <CustomerLayoutContent />
    </FlyToCartProvider>
  );
};

export default CustomerLayout;
