import React, { useMemo, useState, useEffect } from 'react';
import { Layout, Avatar, Dropdown, Tooltip, Badge, Drawer, Button, Grid } from 'antd';
import type { MenuProps } from 'antd';
import { Outlet, Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import {
  DashboardOutlined,
  LogoutOutlined,
  UserOutlined,
  EnvironmentOutlined,
  DownOutlined,
  SunOutlined,
  MoonOutlined,
  ShoppingCartOutlined,
  ShoppingOutlined,
  SearchOutlined,
  PhoneOutlined,
  MailOutlined,
  HeartOutlined,
  HeartFilled,
  VerticalAlignTopOutlined,
  MenuOutlined,
  SmileOutlined,
  HomeOutlined,
  AppstoreOutlined,
  FireOutlined,
  ReadOutlined,
} from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { logout } from '../features/auth/authSlice';
import { useLogoutMutation } from '../features/auth/authApi';
import { setCartDrawerOpen } from '../features/cart/cartSlice';
import { selectWishlistCount } from '../features/wishlist/wishlistSlice';
import CartDrawer from '../features/cart/components/CartDrawer';
import CheckoutModal from '../features/cart/components/CheckoutModal';
import { useTheme } from '../context/ThemeContext';
import { FlyToCartProvider } from '../context/FlyToCartContext';
import NotificationBell from '../components/NotificationBell';

const { Content, Footer } = Layout;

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
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);

  const screens = Grid.useBreakpoint();
  const isMobile = screens.md === false;
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const totalCartQuantity = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  // Scroll to top tracking
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 300) {
        setShowScrollTop(true);
      } else {
        setShowScrollTop(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = searchInput.trim();
    if (location.pathname === '/') {
      if (query) {
        setSearchParams({ q: query, search: query });
      } else {
        setSearchParams({});
      }
      const el = document.getElementById('trending-products') || document.getElementById('all-products');
      el?.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate(`/?q=${encodeURIComponent(query)}`);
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
      dispatch(logout());
      navigate('/login');
    }
  };

  const userInitials = useMemo(() => {
    if (!user?.fullName) return 'KH';
    const parts = user.fullName.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return user.fullName.slice(0, 2).toUpperCase();
  }, [user?.fullName]);

  const profileMenuItems: MenuProps['items'] = user
    ? [
        {
          key: 'user-info',
          disabled: true,
          label: (
            <div style={{ padding: '4px 0', cursor: 'default' }}>
              <div style={{ fontWeight: 600, color: isDark ? '#f8fafc' : '#222222' }}>{user?.fullName || 'Khách hàng'}</div>
              <div style={{ fontSize: 12, color: isDark ? '#94a3b8' : '#777777' }}>{user?.email}</div>
            </div>
          ),
        },
        { type: 'divider' },
        ...(user?.roles?.includes('Admin')
          ? [
              {
                key: 'admin-console',
                icon: <DashboardOutlined style={{ color: '#cb4b27' }} />,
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
          icon: <LogoutOutlined style={{ color: '#eb001b' }} />,
          label: <span style={{ color: '#eb001b', fontWeight: 500 }}>Đăng xuất</span>,
          onClick: handleLogout,
        },
      ]
    : [
        {
          key: 'login',
          icon: <UserOutlined style={{ color: '#cb4b27' }} />,
          label: <Link to="/login" style={{ fontWeight: 600 }}>Đăng nhập</Link>,
        },
        {
          key: 'register',
          icon: <UserOutlined />,
          label: <Link to="/register">Tạo tài khoản mới</Link>,
        },
      ];

  return (
    <Layout
      style={{
        minHeight: '100vh',
        background: isDark ? '#0f172a' : '#faf8f5',
        color: isDark ? '#f1f5f9' : '#222222',
        fontFamily: "'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
      }}
    >
      {/* ==========================================================
          1. TOP HEADER (Responsive: Mobile Drawer trigger / Desktop Full)
         ========================================================== */}
      <header
        style={{
          backgroundColor: isDark ? '#090d16' : '#ffffff',
          borderBottom: isDark ? '1px solid #1e293b' : '1px solid #f0ede6',
          padding: isMobile ? '12px 16px' : '16px 24px',
          position: isMobile ? 'sticky' : 'relative',
          top: 0,
          zIndex: 100,
        }}
      >
        {isMobile ? (
          /* Mobile Header Row */
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Button
                  type="text"
                  icon={<MenuOutlined style={{ fontSize: 20, color: isDark ? '#ffffff' : '#222222' }} />}
                  onClick={() => setMobileDrawerOpen(true)}
                  aria-label="Mở menu điều hướng"
                  style={{ padding: 4 }}
                />
                <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 6, textDecoration: 'none' }}>
                  <div style={{ color: '#cb4b27', display: 'flex', alignItems: 'center' }}>
                    <svg width="28" height="28" viewBox="0 0 40 40" fill="none">
                      <path d="M20 5C14 5 10 11 11 19C12 25 18 29 20 29C22 29 28 25 29 19C30 11 26 5 20 5Z" fill="#cb4b27" />
                      <path d="M20 5V29" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
                      <path d="M12 14C8 12 5 15 6 20C7 24 12 26 14 26C13 22 13 17 12 14Z" fill="#79a206" />
                      <path d="M28 14C32 12 35 15 34 20C33 24 28 26 26 26C27 22 27 17 28 14Z" fill="#79a206" />
                    </svg>
                  </div>
                  <span style={{ fontSize: 22, fontWeight: 900, color: isDark ? '#ffffff' : '#222222', letterSpacing: '-0.02em' }}>
                    Vegist
                  </span>
                </Link>
              </div>

              {/* Mobile Right Actions */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Button
                  type="text"
                  icon={<SearchOutlined style={{ fontSize: 18, color: isDark ? '#ffffff' : '#222222' }} />}
                  onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
                  aria-label="Tìm kiếm sản phẩm"
                  style={{ padding: 4 }}
                />

                <Tooltip title={isDark ? 'Chế độ Sáng' : 'Chế độ Tối'}>
                  <button
                    onClick={toggleTheme}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: isDark ? '#fbbf24' : '#666666',
                      fontSize: 16,
                      padding: 4,
                      display: 'flex',
                      alignItems: 'center',
                    }}
                    aria-label="Đổi giao diện sáng tối"
                  >
                    {isDark ? <SunOutlined /> : <MoonOutlined />}
                  </button>
                </Tooltip>

                <div
                  onClick={() => dispatch(setCartDrawerOpen(true))}
                  style={{ cursor: 'pointer', padding: 4, display: 'flex', alignItems: 'center' }}
                  aria-label="Giỏ hàng"
                >
                  <Badge count={totalCartQuantity} size="small" color="#cb4b27">
                    <ShoppingCartOutlined style={{ fontSize: 20, color: isDark ? '#ffffff' : '#222222' }} />
                  </Badge>
                </div>

                {user ? (
                  <Dropdown menu={{ items: profileMenuItems }} placement="bottomRight" arrow trigger={['click']}>
                    <Avatar
                      style={{
                        backgroundColor: '#cb4b27',
                        color: '#ffffff',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                        width: 28,
                        height: 28,
                        lineHeight: '28px',
                      }}
                    >
                      {userInitials}
                    </Avatar>
                  </Dropdown>
                ) : (
                  <Link
                    to="/login"
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#cb4b27',
                      textDecoration: 'none',
                      padding: '3px 8px',
                      border: '1px solid #cb4b27',
                      borderRadius: 12,
                    }}
                  >
                    Login
                  </Link>
                )}
              </div>
            </div>

            {/* Mobile Search Dropdown Bar */}
            {mobileSearchOpen && (
              <form
                onSubmit={handleSearchSubmit}
                style={{
                  marginTop: 10,
                  display: 'flex',
                  alignItems: 'center',
                  backgroundColor: isDark ? '#1e293b' : '#faf8f5',
                  border: isDark ? '1px solid #334155' : '1px solid #e2ddd5',
                  borderRadius: 24,
                  overflow: 'hidden',
                  padding: '2px 4px 2px 14px',
                  height: 38,
                }}
              >
                <input
                  type="text"
                  placeholder="Tìm kiếm nông sản, trái cây, hạt..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  autoFocus
                  style={{
                    flex: 1,
                    border: 'none',
                    outline: 'none',
                    backgroundColor: 'transparent',
                    fontSize: 13,
                    color: isDark ? '#f8fafc' : '#333333',
                  }}
                />
                <button
                  type="submit"
                  aria-label="Search"
                  style={{
                    backgroundColor: '#79a206',
                    color: '#ffffff',
                    border: 'none',
                    width: 34,
                    height: 30,
                    borderRadius: 15,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <SearchOutlined style={{ fontSize: 13 }} />
                </button>
              </form>
            )}
          </div>
        ) : (
          /* Desktop Header (Shot 1: Logo + Pill Search + Call/Email Widgets) */
          <div
            style={{
              maxWidth: 1320,
              margin: '0 auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 24,
              flexWrap: 'wrap',
            }}
          >
            {/* Logo Vegist / StockFlow with Brand Leaf Motif */}
            <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {/* Vegist Signature Leaf Cluster SVG */}
                <div style={{ color: '#cb4b27', display: 'flex', alignItems: 'center' }}>
                  <svg width="34" height="34" viewBox="0 0 40 40" fill="none">
                    <path d="M20 5C14 5 10 11 11 19C12 25 18 29 20 29C22 29 28 25 29 19C30 11 26 5 20 5Z" fill="#cb4b27" />
                    <path d="M20 5V29" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
                    <path d="M12 14C8 12 5 15 6 20C7 24 12 26 14 26C13 22 13 17 12 14Z" fill="#79a206" />
                    <path d="M28 14C32 12 35 15 34 20C33 24 28 26 26 26C27 22 27 17 28 14Z" fill="#79a206" />
                  </svg>
                </div>
                <div>
                  <span
                    style={{
                      fontSize: 28,
                      fontWeight: 900,
                      letterSpacing: '-0.02em',
                      color: isDark ? '#ffffff' : '#222222',
                      lineHeight: 1,
                      display: 'block',
                    }}
                  >
                    Vegist
                  </span>
                </div>
              </div>
            </Link>

            {/* Large Pill Search Bar with Green Button */}
            <form
              onSubmit={handleSearchSubmit}
              style={{
                flex: 1,
                maxWidth: 560,
                minWidth: 260,
                display: 'flex',
                alignItems: 'center',
                backgroundColor: isDark ? '#1e293b' : '#ffffff',
                border: isDark ? '1px solid #334155' : '1px solid #e2ddd5',
                borderRadius: 30,
                overflow: 'hidden',
                padding: '2px 4px 2px 18px',
                height: 44,
                boxShadow: '0 1px 4px rgba(0, 0, 0, 0.02)',
              }}
            >
              <input
                type="text"
                placeholder="Search our store"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                style={{
                  flex: 1,
                  border: 'none',
                  outline: 'none',
                  backgroundColor: 'transparent',
                  fontSize: 14,
                  color: isDark ? '#f8fafc' : '#333333',
                  padding: '6px 4px',
                }}
              />
              <button
                type="submit"
                aria-label="Search"
                style={{
                  backgroundColor: '#79a206',
                  color: '#ffffff',
                  border: 'none',
                  outline: 'none',
                  width: 44,
                  height: 36,
                  borderRadius: 20,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <SearchOutlined style={{ fontSize: 16 }} />
              </button>
            </form>

            {/* Contact Widgets: Call now & Email now with red circular icons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: '50%',
                    border: '1px solid #cb4b27',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#cb4b27',
                  }}
                >
                  <PhoneOutlined style={{ fontSize: 15 }} />
                </div>
                <div>
                  <div style={{ fontSize: 11, color: isDark ? '#94a3b8' : '#777777', fontWeight: 500 }}>Call now :</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: isDark ? '#f8fafc' : '#222222' }}>
                    +2600 0500 2600
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: '50%',
                    border: '1px solid #cb4b27',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#cb4b27',
                  }}
                >
                  <MailOutlined style={{ fontSize: 15 }} />
                </div>
                <div>
                  <div style={{ fontSize: 11, color: isDark ? '#94a3b8' : '#777777', fontWeight: 500 }}>Email now :</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: isDark ? '#f8fafc' : '#222222' }}>
                    Info@gmail.com
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* ==========================================================
          2. FLOATING PILL NAVIGATION BAR (Desktop Only - Shot 1 Exact Structure)
         ========================================================== */}
      {!isMobile && (
        <div
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 90,
            padding: '10px 24px',
            background: isDark ? 'rgba(15, 23, 42, 0.95)' : 'rgba(250, 248, 245, 0.95)',
            backdropFilter: 'blur(8px)',
          }}
        >
        <div
          style={{
            maxWidth: 1320,
            margin: '0 auto',
            backgroundColor: isDark ? '#1e293b' : '#ffffff',
            borderRadius: 50,
            padding: '8px 26px',
            boxShadow: '0 4px 18px rgba(0, 0, 0, 0.05)',
            border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          {/* Main Navigation Links */}
          <nav style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
            <Link
              to="/"
              style={{
                fontSize: 12.5,
                fontWeight: 700,
                color: isDark ? '#f8fafc' : '#222222',
                textDecoration: 'none',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              HOME <DownOutlined style={{ fontSize: 9 }} />
            </Link>

            <Link
              to="/shop"
              style={{
                fontSize: 12.5,
                fontWeight: 700,
                color: isDark ? '#cbd5e1' : '#333333',
                textDecoration: 'none',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              SHOP <DownOutlined style={{ fontSize: 9 }} />
            </Link>

            <Link
              to="/shop"
              style={{
                fontSize: 12.5,
                fontWeight: 700,
                color: isDark ? '#cbd5e1' : '#333333',
                textDecoration: 'none',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              COLLECTION <DownOutlined style={{ fontSize: 9 }} />
            </Link>

            <Link
              to="/blogs"
              style={{
                fontSize: 12.5,
                fontWeight: 700,
                color: isDark ? '#cbd5e1' : '#333333',
                textDecoration: 'none',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
              }}
            >
              BLOGS
            </Link>

            <a
              href="/#deal-of-the-day"
              style={{
                fontSize: 12.5,
                fontWeight: 700,
                color: isDark ? '#cbd5e1' : '#333333',
                textDecoration: 'none',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              PAGES <DownOutlined style={{ fontSize: 9 }} />
            </a>

            {/* BUY VEGIST with HOT badge */}
            <div style={{ position: 'relative', display: 'inline-block' }}>
              <span
                style={{
                  position: 'absolute',
                  top: -12,
                  right: -8,
                  backgroundColor: '#cb4b27',
                  color: '#ffffff',
                  fontSize: 9,
                  fontWeight: 800,
                  padding: '1px 5px',
                  borderRadius: 2,
                  lineHeight: '12px',
                }}
              >
                HOT
              </span>
              <a
                href="/#trending-products"
                style={{
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: isDark ? '#cbd5e1' : '#333333',
                  textDecoration: 'none',
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                }}
              >
                BUY VEGIST
              </a>
            </div>

            {user?.roles?.includes('Admin') && (
              <Link
                to="/admin"
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: '#cb4b27',
                  textDecoration: 'none',
                  border: '1px solid #cb4b27',
                  padding: '2px 8px',
                  borderRadius: 14,
                }}
              >
                Admin
              </Link>
            )}
            {user?.roles?.includes('Staff') && !user?.roles?.includes('Admin') && (
              <Link
                to="/staff"
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: '#0284c7',
                  textDecoration: 'none',
                  border: '1px solid #0284c7',
                  padding: '2px 8px',
                  borderRadius: 14,
                }}
              >
                Staff
              </Link>
            )}
          </nav>

          {/* Right Announcement & Icons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <span
              style={{
                fontSize: 12.5,
                fontWeight: 500,
                color: isDark ? '#94a3b8' : '#555555',
                display: 'none',
                whiteSpace: 'nowrap',
              }}
              className="lg:inline"
            >
              Free express shipping on orders{' '}
              <strong style={{ color: '#cb4b27', fontWeight: 700 }}>$28.00 !</strong>
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              {/* Theme Toggle */}
              <Tooltip title={isDark ? 'Chế độ Sáng' : 'Chế độ Tối'}>
                <button
                  onClick={toggleTheme}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: isDark ? '#fbbf24' : '#666666',
                    fontSize: 15,
                    padding: 2,
                    display: 'flex',
                    alignItems: 'center',
                  }}
                  aria-label="Đổi giao diện"
                >
                  {isDark ? <SunOutlined /> : <MoonOutlined />}
                </button>
              </Tooltip>

              {/* User Dropdown */}
              <Dropdown menu={{ items: profileMenuItems }} placement="bottomRight" trigger={['click']}>
                <div style={{ cursor: 'pointer', color: isDark ? '#f1f5f9' : '#222222', fontSize: 16 }}>
                  {user ? (
                    <Avatar
                      style={{
                        backgroundColor: '#cb4b27',
                        color: '#ffffff',
                        fontWeight: 700,
                        fontSize: 11,
                        width: 24,
                        height: 24,
                        lineHeight: '24px',
                      }}
                    >
                      {userInitials}
                    </Avatar>
                  ) : (
                    <UserOutlined />
                  )}
                </div>
              </Dropdown>

              {/* Wishlist Icon with count badge */}
              <Link
                to="/wishlist"
                style={{
                  color: isDark ? '#f1f5f9' : '#222222',
                  fontSize: 16,
                  display: 'flex',
                  alignItems: 'center',
                  position: 'relative',
                  textDecoration: 'none',
                }}
                aria-label="Wishlist"
              >
                {wishlistCount > 0 ? <HeartFilled style={{ color: '#ef4444' }} /> : <HeartOutlined />}
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    marginLeft: 4,
                    color: wishlistCount > 0 ? '#ef4444' : isDark ? '#94a3b8' : '#777777',
                  }}
                >
                  {wishlistCount}
                </span>
              </Link>

              {/* Shopping Bag Cart Icon with count badge */}
              <div
                id="header-cart-btn"
                onClick={() => dispatch(setCartDrawerOpen(true))}
                style={{
                  cursor: 'pointer',
                  color: isDark ? '#f1f5f9' : '#222222',
                  fontSize: 16,
                  display: 'flex',
                  alignItems: 'center',
                  position: 'relative',
                }}
                aria-label="Shopping Cart"
              >
                <Badge count={totalCartQuantity} size="small" color="#cb4b27" offset={[4, -4]}>
                  <ShoppingCartOutlined style={{ fontSize: 18 }} />
                </Badge>
              </div>

              <NotificationBell />
            </div>
          </div>
        </div>
      </div>
      )}

      {/* ==========================================================
          MOBILE NAVIGATION DRAWER (Slide-out menu for mobile screens)
         ========================================================== */}
      <Drawer
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ color: '#cb4b27', display: 'flex', alignItems: 'center' }}>
              <svg width="26" height="26" viewBox="0 0 40 40" fill="none">
                <path d="M20 5C14 5 10 11 11 19C12 25 18 29 20 29C22 29 28 25 29 19C30 11 26 5 20 5Z" fill="#cb4b27" />
                <path d="M20 5V29" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
                <path d="M12 14C8 12 5 15 6 20C7 24 12 26 14 26C13 22 13 17 12 14Z" fill="#79a206" />
                <path d="M28 14C32 12 35 15 34 20C33 24 28 26 26 26C27 22 27 17 28 14Z" fill="#79a206" />
              </svg>
            </div>
            <span style={{ fontSize: 20, fontWeight: 900, color: isDark ? '#ffffff' : '#222222' }}>
              Vegist Store
            </span>
          </div>
        }
        placement="left"
        onClose={() => setMobileDrawerOpen(false)}
        open={mobileDrawerOpen}
        styles={{ body: { padding: '16px 20px', backgroundColor: isDark ? '#0f172a' : '#ffffff' } }}
        width={300}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* User Status / Login */}
          {user ? (
            <div style={{ padding: '12px 14px', backgroundColor: isDark ? '#1e293b' : '#faf8f5', borderRadius: 10 }}>
              <div style={{ fontWeight: 700, color: isDark ? '#ffffff' : '#222222' }}>{user.fullName || 'Khách hàng'}</div>
              <div style={{ fontSize: 12, color: isDark ? '#94a3b8' : '#777777', marginBottom: 8 }}>{user.email}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <Link to="/orders" onClick={() => setMobileDrawerOpen(false)} style={{ fontSize: 12.5, color: '#cb4b27', fontWeight: 600 }}>
                  Đơn mua của tôi →
                </Link>
                <Link to="/profile" onClick={() => setMobileDrawerOpen(false)} style={{ fontSize: 12.5, color: isDark ? '#cbd5e1' : '#555555' }}>
                  Hồ sơ cá nhân →
                </Link>
                {user.roles?.includes('Admin') && (
                  <Link to="/admin" onClick={() => setMobileDrawerOpen(false)} style={{ fontSize: 12.5, color: '#059669', fontWeight: 600 }}>
                    Trang Quản trị Admin →
                  </Link>
                )}
                <div
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    handleLogout();
                  }}
                  style={{ fontSize: 12.5, color: '#eb001b', fontWeight: 600, cursor: 'pointer', marginTop: 4 }}
                >
                  Đăng xuất
                </div>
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
                  padding: '8px 0',
                  backgroundColor: '#cb4b27',
                  color: '#ffffff',
                  borderRadius: 20,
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
                  padding: '8px 0',
                  border: '1px solid #cb4b27',
                  color: '#cb4b27',
                  borderRadius: 20,
                  fontSize: 13,
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                Đăng ký
              </Link>
            </div>
          )}

          {/* Nav Links */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Link
              to="/"
              onClick={() => setMobileDrawerOpen(false)}
              style={{ fontSize: 14, fontWeight: 700, color: isDark ? '#ffffff' : '#222222', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}
            >
              <HomeOutlined style={{ color: '#cb4b27' }} /> TRANG CHỦ
            </Link>
            <Link
              to="/shop"
              onClick={() => setMobileDrawerOpen(false)}
              style={{ fontSize: 14, fontWeight: 700, color: isDark ? '#ffffff' : '#222222', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}
            >
              <ShoppingOutlined style={{ color: '#cb4b27' }} /> CỬA HÀNG NÔNG SẢN
            </Link>
            <a
              href="/#categories"
              onClick={() => setMobileDrawerOpen(false)}
              style={{ fontSize: 14, fontWeight: 700, color: isDark ? '#ffffff' : '#222222', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}
            >
              <AppstoreOutlined style={{ color: '#6ca027' }} /> DANH MỤC NÔNG SẢN
            </a>
            <a
              href="/#trending-products"
              onClick={() => setMobileDrawerOpen(false)}
              style={{ fontSize: 14, fontWeight: 700, color: isDark ? '#ffffff' : '#222222', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}
            >
              <FireOutlined style={{ color: '#cb4b27' }} /> SẢN PHẨM NỔI BẬT
            </a>
            <a
              href="/#deal-of-the-day"
              onClick={() => setMobileDrawerOpen(false)}
              style={{ fontSize: 14, fontWeight: 700, color: isDark ? '#ffffff' : '#222222', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}
            >
              <FireOutlined style={{ color: '#ea580c' }} /> DEAL CHỚP NHOÁNG
            </a>
            <Link
              to="/blogs"
              onClick={() => setMobileDrawerOpen(false)}
              style={{ fontSize: 14, fontWeight: 700, color: isDark ? '#ffffff' : '#222222', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}
            >
              <ReadOutlined style={{ color: '#0284c7' }} /> CẨM NANG SỐNG KHỎE
            </Link>
            <Link
              to="/about"
              onClick={() => setMobileDrawerOpen(false)}
              style={{ fontSize: 14, fontWeight: 700, color: isDark ? '#ffffff' : '#222222', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}
            >
              <SmileOutlined style={{ color: '#6ca027' }} /> VỀ CHÚNG TÔI
            </Link>
            <Link
              to="/contact"
              onClick={() => setMobileDrawerOpen(false)}
              style={{ fontSize: 14, fontWeight: 700, color: isDark ? '#ffffff' : '#222222', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}
            >
              <PhoneOutlined style={{ color: '#cb4b27' }} /> LIÊN HỆ & HỖ TRỢ
            </Link>
          </div>

          <div style={{ height: 1, backgroundColor: isDark ? '#334155' : '#eee8df' }} />

          {/* Contact Details */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13, color: isDark ? '#94a3b8' : '#64748b' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <PhoneOutlined style={{ color: '#cb4b27' }} /> Hotline: <strong>+2600 0500 2600</strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <MailOutlined style={{ color: '#cb4b27' }} /> Email: <strong>Info@gmail.com</strong>
            </div>
            <div style={{ fontSize: 12, color: '#6ca027', fontWeight: 600, marginTop: 4 }}>
              ✓ Miễn phí giao hàng cho đơn từ 500.000 ₫
            </div>
          </div>
        </div>
      </Drawer>

      {/* ==========================================================
          3. MAIN CONTENT OUTLET
         ========================================================== */}
      <Content style={{ minHeight: 'calc(100vh - 128px)' }}>
        <Outlet />
      </Content>

      {/* ==========================================================
          4. NEWSLETTER & MOBILE APP STORE SECTION (Shot 7 Exact Top Row)
         ========================================================== */}
      <section
        style={{
          backgroundColor: isDark ? '#090d16' : '#faf8f5',
          borderTop: isDark ? '1px solid #1e293b' : '1px solid #eee8df',
          borderBottom: isDark ? '1px solid #1e293b' : '1px solid #eee8df',
          padding: '48px 24px',
          marginTop: 64,
        }}
      >
        <div
          style={{
            maxWidth: 1320,
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 40,
            alignItems: 'center',
          }}
        >
          {/* Left Block: Our subscribe newsletter */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24 }}>
            <div style={{ flex: 1 }}>
              <h3
                style={{
                  fontSize: 18,
                  fontWeight: 800,
                  marginBottom: 6,
                  color: isDark ? '#ffffff' : '#222222',
                }}
              >
                Our subscribe newsletter
              </h3>
              <p style={{ fontSize: 13, color: isDark ? '#94a3b8' : '#777777', marginBottom: 18 }}>
                And receive 20% off coupon for first shopping
              </p>

              {newsletterSubscribed ? (
                <div style={{ color: '#79a206', fontWeight: 600, fontSize: 13.5 }}>
                  ✓ Subscribed successfully! Use code: <strong>VEG3Y5</strong>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <input
                    type="email"
                    placeholder="Enter your email address"
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    style={{
                      flex: 1,
                      minWidth: 200,
                      padding: '10px 18px',
                      borderRadius: 30,
                      border: isDark ? '1px solid #334155' : '1px solid #e0dacf',
                      outline: 'none',
                      backgroundColor: isDark ? '#1e293b' : '#ffffff',
                      color: isDark ? '#ffffff' : '#222222',
                      fontSize: 13,
                    }}
                  />
                  <button
                    onClick={() => {
                      if (newsletterEmail.includes('@')) setNewsletterSubscribed(true);
                    }}
                    style={{
                      backgroundColor: '#cb4b27',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: 30,
                      padding: '10px 24px',
                      fontWeight: 700,
                      fontSize: 12.5,
                      cursor: 'pointer',
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                    }}
                  >
                    SUBSCRIBE →
                  </button>
                </div>
              )}
            </div>

            {/* Green Mail Outline Graphic */}
            <div style={{ color: '#79a206', flexShrink: 0 }}>
              <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M3 8L10.89 13.26C11.56 13.7 12.44 13.7 13.11 13.26L21 8M5 19H19C20.1 19 21 18.1 21 17V7C21 5.9 20.1 5 19 5H5C3.9 5 3 5.9 3 7V17C3 18.1 3.9 19 5 19Z" />
              </svg>
            </div>
          </div>

          {/* Right Block: Mobile app store */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24 }}>
            <div>
              <h3
                style={{
                  fontSize: 18,
                  fontWeight: 800,
                  marginBottom: 6,
                  color: isDark ? '#ffffff' : '#222222',
                }}
              >
                Mobile app store
              </h3>
              <p style={{ fontSize: 13, color: isDark ? '#94a3b8' : '#777777', marginBottom: 18 }}>
                Check promotions,which are available in.
              </p>

              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                {/* Google Play */}
                <div
                  style={{
                    backgroundColor: '#111111',
                    color: '#ffffff',
                    borderRadius: 6,
                    padding: '6px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    cursor: 'pointer',
                  }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="#ffffff">
                    <path d="M3,20.5V3.5C3,2.91 3.34,2.39 3.84,2.15L13.69,12L3.84,21.85C3.34,21.6 3,21.09 3,20.5M16.81,15.12L6.05,21.34L14.54,12.85L16.81,15.12M20.16,10.81C20.5,11.08 20.75,11.5 20.75,12C20.75,12.5 20.53,12.9 20.18,13.18L17.89,14.5L15.39,12L17.89,9.5L20.16,10.81M6.05,2.66L16.81,8.88L14.54,11.15L6.05,2.66Z" />
                  </svg>
                  <div>
                    <div style={{ fontSize: 9, opacity: 0.8, textTransform: 'uppercase' }}>GET IT ON</div>
                    <div style={{ fontSize: 12, fontWeight: 700, lineHeight: 1 }}>Google Play</div>
                  </div>
                </div>

                {/* App Store */}
                <div
                  style={{
                    backgroundColor: '#111111',
                    color: '#ffffff',
                    borderRadius: 6,
                    padding: '6px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    cursor: 'pointer',
                  }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="#ffffff">
                    <path d="M18.71,19.5C17.88,20.74 17,21.95 15.66,21.97C14.32,22 13.89,21.18 12.37,21.18C10.84,21.18 10.37,21.95 9.1,22C7.79,22.05 6.8,20.68 5.96,19.47C4.25,17 2.94,12.45 4.7,9.39C5.57,7.87 7.13,6.91 8.82,6.88C10.1,6.86 11.32,7.75 12.11,7.75C12.89,7.75 14.37,6.68 15.92,6.84C16.57,6.87 18.39,7.1 19.56,8.82C19.47,8.88 17.39,10.1 17.41,12.63C17.44,15.65 20.06,16.66 20.13,16.69C20.08,16.86 19.68,18.25 18.71,19.5M15.97,4.64C16.67,3.79 17.15,2.61 17.02,1.42C16,1.46 14.77,2.09 14.07,2.91C13.44,3.64 12.89,4.84 13.04,6C14.16,6.09 15.28,5.49 15.97,4.64Z" />
                  </svg>
                  <div>
                    <div style={{ fontSize: 9, opacity: 0.8 }}>Download on the</div>
                    <div style={{ fontSize: 12, fontWeight: 700, lineHeight: 1 }}>App Store</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Green Chat App Graphic */}
            <div style={{ color: '#79a206', flexShrink: 0 }}>
              <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* ==========================================================
          5. FOOTER (Shot 7 Exact 5-Column Layout)
         ========================================================== */}
      <Footer
        style={{
          backgroundColor: isDark ? '#090d16' : '#faf8f5',
          color: isDark ? '#94a3b8' : '#666666',
          padding: '50px 24px 30px',
        }}
      >
        <div
          style={{
            maxWidth: 1320,
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 36,
            marginBottom: 44,
          }}
        >
          {/* Col 1: Vegist Brand & Bio & Socials */}
          <div style={{ gridColumn: 'span 1.3' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 14 }}>
              <svg width="28" height="28" viewBox="0 0 40 40" fill="none">
                <path d="M20 5C14 5 10 11 11 19C12 25 18 29 20 29C22 29 28 25 29 19C30 11 26 5 20 5Z" fill="#cb4b27" />
                <path d="M12 14C8 12 5 15 6 20C7 24 12 26 14 26C13 22 13 17 12 14Z" fill="#79a206" />
                <path d="M28 14C32 12 35 15 34 20C33 24 28 26 26 26C27 22 27 17 28 14Z" fill="#79a206" />
              </svg>
              <span style={{ fontSize: 24, fontWeight: 900, color: isDark ? '#ffffff' : '#222222' }}>
                Vegist
              </span>
            </div>
            <p style={{ fontSize: 13, lineHeight: 1.8, marginBottom: 18, maxWidth: 300 }}>
              It uses a dictionary of over 200 latin words, combined with a handful of model sentence structures
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: isDark ? '#ffffff' : '#222222' }}>Followed by :</span>
              {['W', 'F', 'X', 'I', 'P', 'Y'].map((s, idx) => (
                <span
                  key={idx}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    backgroundColor: isDark ? '#1e293b' : '#eee8dd',
                    color: isDark ? '#cbd5e1' : '#444444',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {s}
                </span>
              ))}
            </div>
          </div>

          {/* Col 2: My account */}
          <div>
            <h4 style={{ fontSize: 15, fontWeight: 800, color: isDark ? '#ffffff' : '#222222', marginBottom: 18 }}>
              My account
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, lineHeight: 2.2, fontSize: 13 }}>
              <li><Link to="/profile" style={{ color: 'inherit', textDecoration: 'none' }}>My account</Link></li>
              <li><span onClick={() => dispatch(setCartDrawerOpen(true))} style={{ cursor: 'pointer' }}>My cart</span></li>
              <li><Link to="/orders" style={{ color: 'inherit', textDecoration: 'none' }}>Order history</Link></li>
              <li><Link to="/wishlist" style={{ color: 'inherit', textDecoration: 'none' }}>Sản phẩm yêu thích (Wishlist)</Link></li>
              <li><Link to="/addresses" style={{ color: 'inherit', textDecoration: 'none' }}>My address</Link></li>
            </ul>
          </div>

          {/* Col 3: Services */}
          <div>
            <h4 style={{ fontSize: 15, fontWeight: 800, color: isDark ? '#ffffff' : '#222222', marginBottom: 18 }}>
              Services
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, lineHeight: 2.2, fontSize: 13 }}>
              <li><Link to="/about" style={{ color: 'inherit', textDecoration: 'none' }}>About Vegist</Link></li>
              <li><Link to="/contact" style={{ color: 'inherit', textDecoration: 'none' }}>Contact Us & FAQ</Link></li>
              <li><Link to="/blogs" style={{ color: 'inherit', textDecoration: 'none' }}>Health & Organic News</Link></li>
              <li><Link to="/shop" style={{ color: 'inherit', textDecoration: 'none' }}>Store Products</Link></li>
              <li><Link to="/orders" style={{ color: 'inherit', textDecoration: 'none' }}>Order Tracking</Link></li>
            </ul>
          </div>

          {/* Col 4: Privacy & terms */}
          <div>
            <h4 style={{ fontSize: 15, fontWeight: 800, color: isDark ? '#ffffff' : '#222222', marginBottom: 18 }}>
              Privacy & terms
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, lineHeight: 2.2, fontSize: 13 }}>
              <li>Payment policy</li>
              <li>Privacy policy</li>
              <li>Return policy</li>
              <li>Shipping policy</li>
              <li>Terms & conditions</li>
            </ul>
          </div>

          {/* Col 5: Top categories */}
          <div>
            <h4 style={{ fontSize: 15, fontWeight: 800, color: isDark ? '#ffffff' : '#222222', marginBottom: 18 }}>
              Top categories
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, lineHeight: 2.2, fontSize: 13 }}>
              <li>Fresh fruits</li>
              <li>Organic wine</li>
              <li>Organic juice</li>
              <li>Dairy & chesse</li>
              <li>Fresh meat</li>
            </ul>
          </div>
        </div>

        {/* Copyright Bar */}
        <div
          style={{
            maxWidth: 1320,
            margin: '0 auto',
            paddingTop: 24,
            borderTop: isDark ? '1px solid #1e293b' : '1px solid #eee8df',
            textAlign: 'center',
            fontSize: 12.5,
            color: isDark ? '#64748b' : '#888888',
          }}
        >
          Copyright © 2026 by spacingtech / StockFlow
        </div>
      </Footer>

      {/* Floating Scroll To Top Button */}
      {showScrollTop && (
        <button
          onClick={scrollToTop}
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            width: 38,
            height: 38,
            borderRadius: '50%',
            backgroundColor: '#ffffff',
            border: '1px solid #79a206',
            color: '#79a206',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
            zIndex: 99,
          }}
          aria-label="Cuộn lên đầu trang"
        >
          <VerticalAlignTopOutlined />
        </button>
      )}

      {/* Cart Drawer & Checkout Modal */}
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