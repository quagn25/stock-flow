import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftOutlined, SunOutlined, MoonOutlined, CheckCircleFilled } from '@ant-design/icons';
import { useTheme } from '../context/ThemeContext';
import { STOREFRONT_COLORS, STOREFRONT_FONTS } from '../components/storefront/tokens';

export interface AuthLayoutProps {
  children: React.ReactNode;
  titlePrefix: string;
  serifSuffix: string;
  subtitle?: string;
  heroQuote?: string;
  heroSubtitle?: string;
  heroImage?: string;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({
  children,
  titlePrefix,
  serifSuffix,
  subtitle,
  heroQuote = 'Thực phẩm thiết yếu, mua sắm gọn gàng mỗi ngày.',
  heroSubtitle = 'Hệ thống siêu thị mini StockFlow giúp bạn dễ dàng chọn mua rau củ, sữa, đồ uống và hàng tiêu dùng với giá minh bạch, hạn dùng rõ ràng.',
  heroImage = 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80',
}) => {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        backgroundColor: isDark ? STOREFRONT_COLORS.darkBg : STOREFRONT_COLORS.bgLight,
        color: isDark ? '#f8fafc' : STOREFRONT_COLORS.textDark,
        fontFamily: STOREFRONT_FONTS.sans,
      }}
    >
      {/* ==========================================================
          LEFT HERO PANEL: StockFlow Branding & Showcase
          (Hidden on mobile/tablet < 992px)
         ========================================================== */}
      <div
        style={{
          flex: '1 1 45%',
          maxWidth: '48%',
          backgroundColor: STOREFRONT_COLORS.primary,
          color: '#ffffff',
          padding: '48px clamp(32px, 5vw, 64px)',
          display: 'none',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'relative',
          overflow: 'hidden',
        }}
        className="auth-left-panel"
      >
        {/* Subtle decorative background circles */}
        <div
          style={{
            position: 'absolute',
            top: -80,
            left: -80,
            width: 300,
            height: 300,
            borderRadius: '50%',
            backgroundColor: 'rgba(255, 255, 255, 0.05)',
            pointerEvents: 'none',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: -100,
            right: -100,
            width: 380,
            height: 380,
            borderRadius: '50%',
            backgroundColor: 'rgba(255, 255, 255, 0.04)',
            pointerEvents: 'none',
          }}
        />

        {/* Brand Header */}
        <div style={{ position: 'relative', zIndex: 2 }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 12, textDecoration: 'none' }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                backgroundColor: 'rgba(255, 255, 255, 0.16)',
                border: '1px solid rgba(255, 255, 255, 0.28)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
            </div>
            <div>
              <span
                style={{
                  fontSize: 24,
                  fontWeight: 800,
                  letterSpacing: '-0.02em',
                  color: '#ffffff',
                  lineHeight: 1.05,
                  display: 'block',
                }}
              >
                StockFlow
              </span>
              <span style={{ fontSize: 10, fontWeight: 600, color: 'rgba(255,255,255,0.85)', letterSpacing: '0.12em' }}>
                SIÊU THỊ MINI
              </span>
            </div>
          </Link>
        </div>

        {/* Central Quote & Showcase Plate */}
        <div style={{ position: 'relative', zIndex: 2, margin: '40px 0' }}>
          <h1
            style={{
              fontFamily: STOREFRONT_FONTS.sans,
              fontWeight: 700,
              fontSize: 'clamp(28px, 2.6vw, 38px)',
              lineHeight: 1.25,
              color: '#ffffff',
              margin: '0 0 16px 0',
              letterSpacing: '-0.02em',
            }}
          >
            {heroQuote}
          </h1>
          <p
            style={{
              fontSize: 14.5,
              color: 'rgba(255, 255, 255, 0.9)',
              lineHeight: 1.6,
              maxWidth: 480,
              margin: '0 0 28px 0',
              fontWeight: 400,
            }}
          >
            {heroSubtitle}
          </p>

          {/* Clean Rounded Showcase Image */}
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <div
              style={{
                width: 'clamp(190px, 20vw, 250px)',
                height: 'clamp(190px, 20vw, 250px)',
                borderRadius: 20,
                overflow: 'hidden',
                boxShadow: '0 16px 36px rgba(0, 0, 0, 0.2)',
                border: '4px solid rgba(255, 255, 255, 0.22)',
              }}
            >
              <img
                src={heroImage}
                alt="Không gian siêu thị mini StockFlow"
                loading="eager"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>

            {/* Clean Label Pill */}
            <div
              style={{
                position: 'absolute',
                bottom: 12,
                right: -12,
                borderRadius: 8,
                backgroundColor: '#ffffff',
                color: STOREFRONT_COLORS.primaryDark,
                padding: '6px 12px',
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.02em',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.14)',
              }}
            >
              Quản lý hạn dùng FEFO
            </div>
          </div>

          {/* Trust Points */}
          <div style={{ marginTop: 32, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, color: '#ffffff' }}>
              <CheckCircleFilled style={{ color: '#a7f3d0', fontSize: 16 }} />
              <span>Hàng hóa thiết yếu đa dạng, niêm yết giá rõ ràng</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, color: '#ffffff' }}>
              <CheckCircleFilled style={{ color: '#a7f3d0', fontSize: 16 }} />
              <span>Theo dõi trạng thái đơn hàng & mua lại chỉ một chạm</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, color: '#ffffff' }}>
              <CheckCircleFilled style={{ color: '#a7f3d0', fontSize: 16 }} />
              <span>Áp dụng mã ưu đãi trực tiếp ngay trong bước thanh toán</span>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            fontSize: 12,
            color: 'rgba(255, 255, 255, 0.8)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid rgba(255, 255, 255, 0.18)',
            paddingTop: 16,
          }}
        >
          <span>© 2026 StockFlow</span>
          <span>Siêu thị mini & POS</span>
        </div>
      </div>

      {/* ==========================================================
          RIGHT FORM PANEL: Clean, Accessible, Elevated Auth Form
         ========================================================== */}
      <div
        style={{
          flex: '1 1 55%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '24px clamp(20px, 4vw, 48px)',
          position: 'relative',
        }}
      >
        {/* Top Controls: Back to Store & Theme Toggle */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 24,
          }}
        >
          <Link
            to="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 13,
              fontWeight: 700,
              color: isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted,
              textDecoration: 'none',
              padding: '6px 14px',
              borderRadius: 20,
              border: `1px solid ${isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight}`,
              backgroundColor: isDark ? STOREFRONT_COLORS.darkCardBg : '#ffffff',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = STOREFRONT_COLORS.primary;
              e.currentTarget.style.borderColor = STOREFRONT_COLORS.primary;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted;
              e.currentTarget.style.borderColor = isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight;
            }}
          >
            <ArrowLeftOutlined style={{ fontSize: 12 }} /> Quay lại trang chủ
          </Link>

          <button
            onClick={toggleTheme}
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              border: `1px solid ${isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight}`,
              backgroundColor: isDark ? STOREFRONT_COLORS.darkCardBg : '#ffffff',
              color: isDark ? '#fbbf24' : '#666666',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              fontSize: 15,
            }}
            title={isDark ? 'Chế độ Sáng' : 'Chế độ Tối'}
            aria-label="Toggle Theme"
          >
            {isDark ? <SunOutlined /> : <MoonOutlined />}
          </button>
        </div>

        {/* Center Card Container */}
        <div
          style={{
            maxWidth: 480,
            width: '100%',
            margin: '0 auto',
            padding: '36px 32px',
            backgroundColor: isDark ? STOREFRONT_COLORS.darkCardBg : '#ffffff',
            borderRadius: 20,
            border: `1px solid ${isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight}`,
            boxShadow: '0 8px 30px rgba(0, 0, 0, 0.04)',
          }}
        >
          {/* Mobile Brand Logo */}
          <div style={{ textAlign: 'center', marginBottom: 20 }} className="auth-mobile-logo">
            <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 8,
                  backgroundColor: STOREFRONT_COLORS.primary,
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <path d="M16 10a4 4 0 0 1-8 0" />
                </svg>
              </div>
              <span style={{ fontSize: 22, fontWeight: 800, color: isDark ? '#ffffff' : STOREFRONT_COLORS.textDark, letterSpacing: '-0.02em' }}>
                StockFlow
              </span>
            </Link>
          </div>

          {/* Form Header */}
          <div style={{ marginBottom: 28 }}>
            <h2
              style={{
                fontSize: 'clamp(24px, 2.5vw, 28px)',
                fontWeight: 800,
                color: isDark ? '#ffffff' : STOREFRONT_COLORS.textDark,
                margin: '0 0 8px 0',
                letterSpacing: '-0.02em',
                lineHeight: 1.25,
              }}
            >
              {titlePrefix}{' '}
              <span style={{ color: STOREFRONT_COLORS.primary }}>
                {serifSuffix}
              </span>
            </h2>
            {subtitle && (
              <p
                style={{
                  fontSize: 13.5,
                  color: isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted,
                  margin: 0,
                  lineHeight: 1.5,
                }}
              >
                {subtitle}
              </p>
            )}
          </div>

          {/* Form Content */}
          {children}
        </div>

        {/* Bottom copyright on right */}
        <div
          style={{
            textAlign: 'center',
            fontSize: 12,
            color: isDark ? '#64748b' : '#a8a29e',
            marginTop: 24,
          }}
        >
          An toàn · Bảo mật · Siêu thị mini StockFlow
        </div>
      </div>

      {/* Embedded CSS for responsive breakpoint */}
      <style>{`
        @media (min-width: 992px) {
          .auth-left-panel {
            display: flex !important;
          }
          .auth-mobile-logo {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
};

export default AuthLayout;
