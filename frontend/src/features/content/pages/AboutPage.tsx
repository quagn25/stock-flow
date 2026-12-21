import React from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumb, Button, Row, Col, Card } from 'antd';
import {
  CheckCircleOutlined,
  SafetyOutlined,
  ShoppingOutlined,
  FieldTimeOutlined,
} from '@ant-design/icons';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { useTheme } from '../../../context/ThemeContext';
import { STOREFRONT_COLORS, STOREFRONT_FONTS } from '../../../components/storefront/tokens';

export const AboutPage: React.FC = () => {
  useDocumentTitle('Giới Thiệu StockFlow');
  const { isDark } = useTheme();

  const surfaceBg = isDark ? STOREFRONT_COLORS.darkCardBg : '#ffffff';
  const borderCol = isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight;
  const textMain = isDark ? '#f8fafc' : STOREFRONT_COLORS.textDark;
  const textMuted = isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted;

  const pillars = [
    {
      icon: <ShoppingOutlined style={{ fontSize: 22, color: STOREFRONT_COLORS.primary }} />,
      title: 'Hàng thiết yếu rõ ràng',
      desc: 'Tập trung vào thực phẩm, sữa, đồ uống, gia vị và hàng tiêu dùng hàng ngày với giá niêm yết minh bạch.',
    },
    {
      icon: <FieldTimeOutlined style={{ fontSize: 22, color: STOREFRONT_COLORS.primary }} />,
      title: 'Quản lý lô & HSD theo FEFO',
      desc: 'Theo dõi hạn sử dụng từng lô hàng, ưu tiên lô hết hạn sớm xuất trước để giảm thất thoát và đảm bảo chất lượng.',
    },
    {
      icon: <SafetyOutlined style={{ fontSize: 22, color: STOREFRONT_COLORS.primary }} />,
      title: 'Đồng bộ POS & Đặt hàng online',
      desc: 'Dữ liệu bán tại quầy, đơn trực tuyến và tồn kho cập nhật chung trên một hệ thống duy nhất.',
    },
  ];

  return (
    <div style={{ minHeight: '100vh', backgroundColor: isDark ? STOREFRONT_COLORS.darkBg : STOREFRONT_COLORS.bgLight, fontFamily: STOREFRONT_FONTS.sans, paddingBottom: 60 }}>
      <div style={{ backgroundColor: surfaceBg, borderBottom: `1px solid ${borderCol}`, padding: '16px 24px' }}>
        <div style={{ maxWidth: 1120, margin: '0 auto' }}>
          <Breadcrumb
            separator=">"
            items={[
              { title: <Link to="/" style={{ color: STOREFRONT_COLORS.primary, fontWeight: 600 }}>Trang chủ</Link> },
              { title: <span style={{ fontWeight: 700, color: textMain }}>Giới thiệu</span> },
            ]}
          />
        </div>
      </div>

      <div style={{ maxWidth: 1120, margin: '36px auto 0', padding: '0 24px', display: 'flex', flexDirection: 'column', gap: 28 }}>
        <div
          style={{
            backgroundColor: surfaceBg,
            borderRadius: 14,
            border: `1px solid ${borderCol}`,
            padding: 'clamp(24px, 4vw, 40px)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 32,
            alignItems: 'center',
          }}
        >
          <div>
            <h1 style={{ fontSize: 'clamp(26px, 3.5vw, 36px)', fontWeight: 800, color: textMain, margin: '0 0 14px', letterSpacing: '-0.02em' }}>
              Về <span style={{ color: STOREFRONT_COLORS.primary }}>StockFlow</span>
            </h1>
            <p style={{ fontSize: 15, color: textMuted, lineHeight: 1.7, margin: '0 0 20px' }}>
              StockFlow là hệ thống siêu thị mini và quản lý bán hàng hợp nhất, kết nối trực tiếp trải nghiệm mua sắm trực tuyến, quầy thu ngân POS và quy trình quản lý tồn kho theo lô hạn sử dụng (FEFO).
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14, color: textMain, marginBottom: 24 }}>
              <div><CheckCircleOutlined style={{ color: STOREFRONT_COLORS.primary, marginRight: 8 }} />Giá bán hiển thị rõ ràng bằng VNĐ (₫)</div>
              <div><CheckCircleOutlined style={{ color: STOREFRONT_COLORS.primary, marginRight: 8 }} />Kiểm soát tồn kho &amp; cảnh báo hàng sắp hết</div>
              <div><CheckCircleOutlined style={{ color: STOREFRONT_COLORS.primary, marginRight: 8 }} />Hỗ trợ đặt lại nhanh từ lịch sử đơn hàng</div>
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link to="/shop">
                <Button type="primary" size="large" style={{ backgroundColor: STOREFRONT_COLORS.primary, borderColor: STOREFRONT_COLORS.primary, borderRadius: 8 }}>
                  Xem sản phẩm
                </Button>
              </Link>
              <Link to="/contact">
                <Button size="large" style={{ borderRadius: 8 }}>
                  Liên hệ cửa hàng
                </Button>
              </Link>
            </div>
          </div>

          <div style={{ borderRadius: 12, overflow: 'hidden', border: `1px solid ${borderCol}` }}>
            <img
              src="https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80"
              alt="Kệ hàng siêu thị mini StockFlow"
              loading="lazy"
              style={{ width: '100%', height: 280, objectFit: 'cover', display: 'block' }}
            />
          </div>
        </div>

        <Row gutter={[20, 20]}>
          {pillars.map((p) => (
            <Col xs={24} md={8} key={p.title}>
              <Card
                style={{ height: '100%', borderRadius: 12, borderColor: borderCol, backgroundColor: surfaceBg }}
                styles={{ body: { padding: 24 } }}
              >
                <div style={{ marginBottom: 12 }}>{p.icon}</div>
                <h2 style={{ fontSize: 17, fontWeight: 700, color: textMain, margin: '0 0 8px' }}>{p.title}</h2>
                <p style={{ fontSize: 14, color: textMuted, lineHeight: 1.6, margin: 0 }}>{p.desc}</p>
              </Card>
            </Col>
          ))}
        </Row>

        <Card
          style={{ borderRadius: 12, borderColor: borderCol, backgroundColor: surfaceBg }}
          styles={{ body: { padding: 24 } }}
        >
          <h2 style={{ fontSize: 18, fontWeight: 700, color: textMain, margin: '0 0 8px' }}>
            Thông tin pháp lý &amp; chính sách giao hàng
          </h2>
          <p style={{ fontSize: 14, color: textMuted, lineHeight: 1.65, margin: 0 }}>
            Địa chỉ chính thức, số hotline, email chăm sóc khách hàng và biểu phí giao hàng đang được chủ cửa hàng cập nhật trong mục Cài đặt cửa hàng.
          </p>
        </Card>
      </div>
    </div>
  );
};

export default AboutPage;
