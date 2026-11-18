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
  heroQuote = 'Tươi ngon từ nông trại, an lành cho mỗi bữa ăn.',
  heroSubtitle = 'Hàng ngàn sản phẩm nông sản hữu cơ, trái cây sạch và hạt dinh dưỡng cao cấp được tuyển chọn nghiêm ngặt.',
  heroImage = 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=800&q=80',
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
          LEFT HERO PANEL: Vegist Organic Branding & Visual Showcase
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
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
            <div style={{ color: '#ffffff', display: 'flex', alignItems: 'center' }}>
              <svg width="36" height="36" viewBox="0 0 40 40" fill="none">
                <path d="M20 5C14 5 10 11 11 19C12 25 18 29 20 29C22 29 28 25 29 19C30 11 26 5 20 5Z" fill="#ffffff" />
                <path d="M20 5V29" stroke="#cb4b27" strokeWidth="1.5" strokeLinecap="round" />
                <path d="M12 14C8 12 5 15 6 20C7 24 12 26 14 26C13 22 13 17 12 14Z" fill="#79a206" />
                <path d="M28 14C32 12 35 15 34 20C33 24 28 26 26 26C27 22 27 17 28 14Z" fill="#79a206" />
              </svg>
            </div>
            <div>
              <span
                style={{
                  fontSize: 26,
                  fontWeight: 900,
                  letterSpacing: '-0.02em',
                  color: '#ffffff',
                  lineHeight: 1,
                  display: 'block',
                }}
              >
                Vegist
              </span>
              <span style={{ fontSize: 9.5, fontWeight: 700, color: 'rgba(255,255,255,0.85)', letterSpacing: '0.15em' }}>
                ORGANIC STORE
              </span>
            </div>
          </Link>
        </div>

        {/* Central Quote & Showcase Plate */}
        <div style={{ position: 'relative', zIndex: 2, margin: '40px 0' }}>
          <h1
            style={{
              fontFamily: STOREFRONT_FONTS.serif,
              fontStyle: 'italic',
              fontWeight: 400,
              fontSize: 'clamp(28px, 2.8vw, 42px)',
              lineHeight: 1.25,
              color: '#ffffff',
              margin: '0 0 16px 0',
              letterSpacing: '-0.02em',
            }}
          >
            "{heroQuote}"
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

          {/* Plate Image with Yellow Circular Sticker Badge */}
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <div
              style={{
                width: 'clamp(180px, 20vw, 240px)',
                height: 'clamp(180px, 20vw, 240px)',
                borderRadius: '50%',
                overflow: 'hidden',
                boxShadow: '0 16px 36px rgba(0, 0, 0, 0.25)',
                border: '6px solid rgba(255, 255, 255, 0.2)',
              }}
            >
              <img
                src={heroImage}
                alt="Vegist Farm"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>

            {/* Rotating Yellow Badge */}
            <div
              style={{
                position: 'absolute',
                top: -10,
                right: -10,
                width: 76,
                height: 76,
                borderRadius: '50%',
                backgroundColor: STOREFRONT_COLORS.yellow,
                color: STOREFRONT_COLORS.textDark,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                padding: 6,
                fontSize: 8,
                fontWeight: 900,
                lineHeight: 1.15,
                transform: 'rotate(12deg)',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
              }}
            >
              <span style={{ fontSize: 11 }}>🌱</span>
              <span>100% ORGANIC</span>
              <span style={{ fontSize: 7, opacity: 0.85 }}>VEGIST 2026</span>
            </div>
          </div>

          {/* Trust Points */}
          <div style={{ marginTop: 32, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: '#ffffff' }}>
              <CheckCircleFilled style={{ color: STOREFRONT_COLORS.yellow, fontSize: 16 }} />
              <span>Nông sản tươi đạt tiêu chuẩn VietGAP & GlobalGAP</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: '#ffffff' }}>
              <CheckCircleFilled style={{ color: STOREFRONT_COLORS.yellow, fontSize: 16 }} />
              <span>Giao hàng hỏa tốc trong 2 giờ tại nội thành</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: '#ffffff' }}>
              <CheckCircleFilled style={{ color: STOREFRONT_COLORS.yellow, fontSize: 16 }} />
              <span>Tích điểm thành viên & ưu đãi độc quyền tới 50%</span>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            fontSize: 12,
            color: 'rgba(255, 255, 255, 0.75)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid rgba(255, 255, 255, 0.15)',
            paddingTop: 16,
          }}
        >
          <span>© 2026 Vegist Organic Storefront</span>
          <span>Hotline: 1900 6868</span>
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
            <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
              <div style={{ color: STOREFRONT_COLORS.primary, display: 'flex', alignItems: 'center' }}>
                <svg width="32" height="32" viewBox="0 0 40 40" fill="none">
                  <path d="M20 5C14 5 10 11 11 19C12 25 18 29 20 29C22 29 28 25 29 19C30 11 26 5 20 5Z" fill="#cb4b27" />
                  <path d="M20 5V29" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
                  <path d="M12 14C8 12 5 15 6 20C7 24 12 26 14 26C13 22 13 17 12 14Z" fill="#79a206" />
                  <path d="M28 14C32 12 35 15 34 20C33 24 28 26 26 26C27 22 27 17 28 14Z" fill="#79a206" />
                </svg>
              </div>
              <span style={{ fontSize: 24, fontWeight: 900, color: isDark ? '#ffffff' : STOREFRONT_COLORS.textDark, letterSpacing: '-0.02em' }}>
                Vegist
              </span>
            </Link>
          </div>

          {/* Form Header */}
          <div style={{ marginBottom: 28 }}>
            <h2
              style={{
                fontSize: 'clamp(24px, 2.5vw, 30px)',
                fontWeight: 900,
                color: isDark ? '#ffffff' : STOREFRONT_COLORS.textDark,
                margin: '0 0 8px 0',
                letterSpacing: '-0.02em',
                lineHeight: 1.2,
              }}
            >
              {titlePrefix}{' '}
              <span
                style={{
                  fontFamily: STOREFRONT_FONTS.serif,
                  fontWeight: 400,
                  fontStyle: 'italic',
                  textDecoration: 'underline',
                  textDecorationColor: STOREFRONT_COLORS.primary,
                  textUnderlineOffset: '5px',
                  textDecorationThickness: '2px',
                }}
              >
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
          An toàn • Bảo mật • Chuẩn nông sản hữu cơ Vegist Store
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
