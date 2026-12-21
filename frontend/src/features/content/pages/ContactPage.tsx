import React from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumb, Card, Collapse, Row, Col, Alert } from 'antd';
import {
  PhoneOutlined,
  MailOutlined,
  EnvironmentOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { useTheme } from '../../../context/ThemeContext';
import { useGetStoreSettingsQuery } from '../../settings/storeSettingsApi';
import { getStoreSettings } from '../../settings/storeSettings';
import { STOREFRONT_COLORS, STOREFRONT_FONTS } from '../../../components/storefront/tokens';

const FAQ_ITEMS = [
  {
    key: '1',
    label: 'Làm thế nào để hủy đơn hàng đã đặt?',
    children: 'Bạn có thể vào mục Đơn mua của tôi và bấm Hủy đơn đối với các đơn đang ở trạng thái Chờ xác nhận (Pending).',
  },
  {
    key: '2',
    label: 'Tôi có thể mua lại các món đã đặt trước đó không?',
    children: 'Có. Trong trang Đơn mua của tôi, mỗi đơn hàng đều có nút Mua lại để thêm nhanh sản phẩm vào giỏ.',
  },
  {
    key: '3',
    label: 'StockFlow hỗ trợ những hình thức thanh toán nào?',
    children: 'Hiện hệ thống hỗ trợ thanh toán khi nhận hàng (COD) và chuyển khoản ngân hàng qua mã VietQR.',
  },
  {
    key: '4',
    label: 'Chính sách phí vận chuyển như thế nào?',
    children: 'Chính sách phí vận chuyển chính thức đang được chủ cửa hàng cập nhật. Vui lòng kiểm tra tổng tiền tại bước Xác nhận đặt hàng.',
  },
];

export const ContactPage: React.FC = () => {
  useDocumentTitle('Liên Hệ & Hỗ Trợ - StockFlow');
  const { isDark } = useTheme();
  const { data: remoteSettings } = useGetStoreSettingsQuery();
  const settings = remoteSettings || getStoreSettings();

  const surfaceBg = isDark ? STOREFRONT_COLORS.darkCardBg : '#ffffff';
  const borderCol = isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight;
  const textMain = isDark ? '#f8fafc' : STOREFRONT_COLORS.textDark;
  const textMuted = isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted;

  const infoCards = [
    {
      icon: <EnvironmentOutlined style={{ fontSize: 20, color: STOREFRONT_COLORS.primary }} />,
      title: 'Địa chỉ cửa hàng',
      value: settings.address || 'Đang cập nhật',
    },
    {
      icon: <PhoneOutlined style={{ fontSize: 20, color: STOREFRONT_COLORS.primary }} />,
      title: 'Hotline hỗ trợ',
      value: settings.hotline || 'Đang cập nhật',
    },
    {
      icon: <MailOutlined style={{ fontSize: 20, color: STOREFRONT_COLORS.primary }} />,
      title: 'Email liên hệ',
      value: settings.email || 'Đang cập nhật',
    },
    {
      icon: <ClockCircleOutlined style={{ fontSize: 20, color: STOREFRONT_COLORS.primary }} />,
      title: 'Giờ mở cửa',
      value: 'Đang cập nhật bởi cửa hàng',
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
              { title: <span style={{ fontWeight: 700, color: textMain }}>Liên hệ &amp; Hỗ trợ</span> },
            ]}
          />
        </div>
      </div>

      <div style={{ maxWidth: 1120, margin: '36px auto 0', padding: '0 24px', display: 'flex', flexDirection: 'column', gap: 28 }}>
        <div>
          <h1 style={{ fontSize: 'clamp(26px, 3.5vw, 34px)', fontWeight: 800, color: textMain, margin: '0 0 8px', letterSpacing: '-0.02em' }}>
            Liên hệ &amp; <span style={{ color: STOREFRONT_COLORS.primary }}>Câu hỏi thường gặp</span>
          </h1>
          <p style={{ fontSize: 15, color: textMuted, margin: 0 }}>
            Thông tin liên hệ được lấy trực tiếp từ cấu hình cửa hàng StockFlow.
          </p>
        </div>

        <Row gutter={[16, 16]}>
          {infoCards.map((item) => (
            <Col xs={24} sm={12} lg={6} key={item.title}>
              <Card
                style={{ height: '100%', borderRadius: 12, borderColor: borderCol, backgroundColor: surfaceBg }}
                styles={{ body: { padding: 20 } }}
              >
                <div style={{ marginBottom: 10 }}>{item.icon}</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: textMain, marginBottom: 4 }}>{item.title}</div>
                <div style={{ fontSize: 13.5, color: textMuted, lineHeight: 1.5 }}>{item.value}</div>
              </Card>
            </Col>
          ))}
        </Row>

        <Alert
          type="info"
          showIcon
          title="Biểu mẫu gửi tin nhắn trực tuyến đang được hoàn thiện"
          description="Hiện hệ thống chưa kích hoạt gửi email tự động từ biểu mẫu web. Bạn vui lòng liên hệ trực tiếp qua thông tin cửa hàng ở trên khi được cập nhật."
        />

        <Card
          title="Câu hỏi thường gặp (FAQ)"
          style={{ borderRadius: 12, borderColor: borderCol, backgroundColor: surfaceBg }}
        >
          <Collapse items={FAQ_ITEMS} defaultActiveKey={['1']} bordered={false} />
        </Card>
      </div>
    </div>
  );
};

export default ContactPage;
