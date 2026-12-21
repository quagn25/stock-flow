import React from 'react';
import { useNavigate } from 'react-router-dom';
import { HomeOutlined, ShoppingOutlined, BookOutlined, CustomerServiceOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useTheme } from '../../context/ThemeContext';
import { STOREFRONT_COLORS, STOREFRONT_FONTS } from '../../components/storefront/tokens';

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();
  const { isDark } = useTheme();
  useDocumentTitle('404 - Không Tìm Thấy Trang');

  const surfaceBg = isDark ? STOREFRONT_COLORS.darkCardBg : '#ffffff';
  const borderCol = isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight;
  const textMain = isDark ? '#f8fafc' : STOREFRONT_COLORS.textDark;
  const textMuted = isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted;

  return (
    <div
      style={{
        minHeight: '75vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px 16px',
        backgroundColor: isDark ? STOREFRONT_COLORS.darkBg : STOREFRONT_COLORS.bgLight,
        fontFamily: STOREFRONT_FONTS.sans,
      }}
    >
      <div
        style={{
          maxWidth: 520,
          width: '100%',
          textAlign: 'center',
          backgroundColor: surfaceBg,
          borderRadius: 16,
          padding: '40px 28px',
          border: `1px solid ${borderCol}`,
        }}
      >
        <div
          style={{
            display: 'inline-block',
            padding: '4px 12px',
            borderRadius: 999,
            backgroundColor: isDark ? 'rgba(13, 148, 104, 0.18)' : '#ecfdf5',
            color: STOREFRONT_COLORS.primary,
            fontSize: 13,
            fontWeight: 700,
            marginBottom: 16,
          }}
        >
          Lỗi 404
        </div>

        <h1
          style={{
            fontSize: 26,
            fontWeight: 800,
            color: textMain,
            margin: '0 0 10px',
            letterSpacing: '-0.02em',
          }}
        >
          Không tìm thấy trang yêu cầu
        </h1>

        <p style={{ color: textMuted, fontSize: 14.5, lineHeight: 1.6, margin: '0 0 28px' }}>
          Đường dẫn bạn truy cập có thể đã thay đổi hoặc không còn tồn tại. Bạn có thể quay về trang chủ hoặc tiếp tục mua sắm tại StockFlow.
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 24 }}>
          <Button
            type="primary"
            size="large"
            icon={<HomeOutlined />}
            onClick={() => navigate('/')}
            style={{ backgroundColor: STOREFRONT_COLORS.primary, borderColor: STOREFRONT_COLORS.primary, borderRadius: 10 }}
          >
            Về trang chủ
          </Button>
          <Button
            size="large"
            icon={<ShoppingOutlined />}
            onClick={() => navigate('/shop')}
            style={{ borderRadius: 10 }}
          >
            Xem sản phẩm
          </Button>
        </div>

        <div
          style={{
            paddingTop: 16,
            borderTop: `1px solid ${borderCol}`,
            display: 'flex',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: 16,
            fontSize: 13,
            color: textMuted,
          }}
        >
          <button
            type="button"
            onClick={() => navigate('/blogs')}
            style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <BookOutlined /> Cẩm nang mua sắm
          </button>
          <button
            type="button"
            onClick={() => navigate('/about')}
            style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}
          >
            Giới thiệu StockFlow
          </button>
          <button
            type="button"
            onClick={() => navigate('/contact')}
            style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <CustomerServiceOutlined /> Liên hệ hỗ trợ
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;
