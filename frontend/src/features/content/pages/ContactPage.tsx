import React, { useState } from 'react';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { Link } from 'react-router-dom';
import {
  Breadcrumb,
  Form,
  Input,
  Select,
  Button,
  message,
  Grid,
  Collapse,
} from 'antd';
import {
  PhoneOutlined,
  MailOutlined,
  EnvironmentOutlined,
  ClockCircleOutlined,
  SendOutlined,
  CheckCircleOutlined,
  QuestionCircleOutlined,
} from '@ant-design/icons';
import { STOREFRONT_COLORS } from '../../../components/storefront/tokens';
import { useTheme } from '../../../context/ThemeContext';

const { TextArea } = Input;
const { Option } = Select;
const { useBreakpoint } = Grid;

export const ContactPage: React.FC = () => {
  useDocumentTitle('Liên Hệ & Hỗ Trợ Khách Hàng');
  const { isDark } = useTheme();
  const screens = useBreakpoint();
  const isMobile = screens.md === false;
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (_values: any) => {
    setSubmitting(true);
    // Simulate API call for contact message
    await new Promise((resolve) => setTimeout(resolve, 800));
    setSubmitting(false);
    setSubmitted(true);
    message.success('Cảm ơn bạn! Tin nhắn của bạn đã được gửi thành công. Vegist sẽ phản hồi trong vòng 24h.');
    form.resetFields();
  };

  const faqItems = [
    {
      key: '1',
      label: <span style={{ fontWeight: 700 }}>Đơn hàng nông sản được giao trong bao lâu?</span>,
      children: (
        <p style={{ margin: 0, color: isDark ? '#cbd5e1' : '#555555', lineHeight: 1.6 }}>
          Đối với khu vực nội thành TP. Hồ Chí Minh và Hà Nội, Vegist cam kết giao hàng hỏa tốc trong vòng <strong>2 giờ</strong> bằng túi giữ nhiệt bảo ôn. Đơn hàng ngoại thành được giao trong ngày theo khung giờ bạn lựa chọn.
        </p>
      ),
    },
    {
      key: '2',
      label: <span style={{ fontWeight: 700 }}>Chính sách đổi trả nếu rau củ bị dập úa trong quá trình vận chuyển?</span>,
      children: (
        <p style={{ margin: 0, color: isDark ? '#cbd5e1' : '#555555', lineHeight: 1.6 }}>
          Vegist áp dụng chính sách <strong>1 đổi 1 hoặc hoàn tiền 100% trong vòng 24 giờ</strong>. Bạn chỉ cần chụp ảnh tình trạng sản phẩm và gửi qua Hotline hoặc Zalo OA, nhân viên chăm sóc sẽ giao sản phẩm mới thay thế ngay lập tức.
        </p>
      ),
    },
    {
      key: '3',
      label: <span style={{ fontWeight: 700 }}>Làm thế nào để nông hộ hoặc đại lý hợp tác cùng Vegist?</span>,
      children: (
        <p style={{ margin: 0, color: isDark ? '#cbd5e1' : '#555555', lineHeight: 1.6 }}>
          Chúng tôi luôn chào đón các nông hộ canh tác theo chuẩn VietGAP/GlobalGAP tham gia mạng lưới. Vui lòng chọn chủ đề <em>"Hợp tác nhà cung cấp / Đại lý"</em> trong form liên hệ, ban thu mua của Vegist sẽ liên hệ khảo sát thực địa trong 48h.
        </p>
      ),
    },
  ];

  return (
    <div style={{ minHeight: '100vh', backgroundColor: isDark ? '#0f172a' : '#faf8f5', paddingBottom: 80 }}>
      {/* 1. Breadcrumbs & Banner */}
      <div
        style={{
          backgroundColor: isDark ? '#090d16' : '#f4eee4',
          borderBottom: isDark ? '1px solid #1e293b' : '1px solid #ece7dd',
          padding: '24px 24px 32px',
        }}
      >
        <div style={{ maxWidth: 1320, margin: '0 auto' }}>
          <Breadcrumb
            separator=">"
            items={[
              { title: <Link to="/" style={{ color: STOREFRONT_COLORS.primary, fontWeight: 600 }}>Trang chủ</Link> },
              { title: <span style={{ color: isDark ? '#94a3b8' : '#666666' }}>Liên hệ</span> },
            ]}
          />
          <div style={{ marginTop: 16 }}>
            <span style={{ fontSize: 13, fontWeight: 800, color: STOREFRONT_COLORS.secondary, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Trung Tâm Hỗ Trợ
            </span>
            <h1
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: isMobile ? 28 : 38,
                fontWeight: 900,
                color: isDark ? '#ffffff' : '#222222',
                margin: '6px 0 10px',
              }}
            >
              Liên Hệ Với <span style={{ fontStyle: 'italic', color: STOREFRONT_COLORS.primary }}>Vegist</span>
            </h1>
            <p style={{ color: isDark ? '#94a3b8' : '#666666', fontSize: 15, maxWidth: 650, margin: 0 }}>
              Bạn có câu hỏi về nguồn gốc nông sản, cần hỗ trợ đơn hàng hay muốn hợp tác phân phối? Đội ngũ Vegist luôn lắng nghe và phục vụ bạn tận tình.
            </p>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1320, margin: '40px auto 0', padding: '0 24px' }}>
        {/* 2. Three Info Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)',
            gap: 24,
            marginBottom: 48,
          }}
        >
          {/* Card 1: Address */}
          <div
            style={{
              backgroundColor: isDark ? '#1e293b' : '#ffffff',
              borderRadius: 14,
              padding: '28px 24px',
              border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
              boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
              display: 'flex',
              gap: 16,
              alignItems: 'flex-start',
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: '50%',
                backgroundColor: '#fee2e2',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                color: STOREFRONT_COLORS.primary,
              }}
            >
              <EnvironmentOutlined style={{ fontSize: 22 }} />
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: STOREFRONT_COLORS.secondary, textTransform: 'uppercase', marginBottom: 4 }}>
                Showroom & Nông Trại
              </div>
              <h3 style={{ fontSize: 16, fontWeight: 800, margin: '0 0 8px', color: isDark ? '#ffffff' : '#222222' }}>
                Trụ Sở Trung Tâm
              </h3>
              <p style={{ fontSize: 13.5, color: isDark ? '#94a3b8' : '#666666', margin: 0, lineHeight: 1.5 }}>
                Số 88 Nông Trại Xanh, Phường Tân Phong, Quận 7, TP. Hồ Chí Minh
              </p>
            </div>
          </div>

          {/* Card 2: Hotline */}
          <div
            style={{
              backgroundColor: isDark ? '#1e293b' : '#ffffff',
              borderRadius: 14,
              padding: '28px 24px',
              border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
              boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
              display: 'flex',
              gap: 16,
              alignItems: 'flex-start',
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: '50%',
                backgroundColor: '#ecfdf5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                color: STOREFRONT_COLORS.secondary,
              }}
            >
              <PhoneOutlined style={{ fontSize: 22 }} />
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: STOREFRONT_COLORS.secondary, textTransform: 'uppercase', marginBottom: 4 }}>
                Hotline 24/7
              </div>
              <h3 style={{ fontSize: 16, fontWeight: 800, margin: '0 0 8px', color: isDark ? '#ffffff' : '#222222' }}>
                +2600 0500 2600
              </h3>
              <p style={{ fontSize: 13.5, color: isDark ? '#94a3b8' : '#666666', margin: 0, lineHeight: 1.5 }}>
                Hỗ trợ đặt hàng nhanh và tiếp nhận góp ý từ 06:30 – 21:30 hàng ngày
              </p>
            </div>
          </div>

          {/* Card 3: Email */}
          <div
            style={{
              backgroundColor: isDark ? '#1e293b' : '#ffffff',
              borderRadius: 14,
              padding: '28px 24px',
              border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
              boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
              display: 'flex',
              gap: 16,
              alignItems: 'flex-start',
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: '50%',
                backgroundColor: '#e0f2fe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                color: '#0284c7',
              }}
            >
              <MailOutlined style={{ fontSize: 22 }} />
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: STOREFRONT_COLORS.secondary, textTransform: 'uppercase', marginBottom: 4 }}>
                Email Hỗ Trợ
              </div>
              <h3 style={{ fontSize: 16, fontWeight: 800, margin: '0 0 8px', color: isDark ? '#ffffff' : '#222222' }}>
                Info@gmail.com
              </h3>
              <p style={{ fontSize: 13.5, color: isDark ? '#94a3b8' : '#666666', margin: 0, lineHeight: 1.5 }}>
                Phản hồi báo giá hợp tác nhà hàng, trường học trong vòng 24 giờ
              </p>
            </div>
          </div>
        </div>

        {/* 3. Form & Showroom Hours 2-Column Section */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr' : '1.2fr 1fr',
            gap: 36,
            marginBottom: 60,
          }}
        >
          {/* Contact Form */}
          <div
            style={{
              backgroundColor: isDark ? '#1e293b' : '#ffffff',
              borderRadius: 16,
              padding: isMobile ? '24px 20px' : '36px 36px',
              border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
              boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
            }}
          >
            <h2
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: 24,
                fontWeight: 900,
                color: isDark ? '#ffffff' : '#222222',
                margin: '0 0 8px',
              }}
            >
              Gửi Tin Nhắn Cho Vegist
            </h2>
            <p style={{ color: isDark ? '#94a3b8' : '#666666', fontSize: 14, marginBottom: 24 }}>
              Điền thông tin bên dưới, nhân viên chăm sóc khách hàng của chúng tôi sẽ liên hệ lại ngay.
            </p>

            {submitted ? (
              <div
                style={{
                  padding: '32px 24px',
                  textAlign: 'center',
                  backgroundColor: isDark ? '#0f172a' : '#ecfdf5',
                  borderRadius: 12,
                  border: '1px solid #a7f3d0',
                }}
              >
                <CheckCircleOutlined style={{ fontSize: 48, color: '#10b981', marginBottom: 12 }} />
                <h3 style={{ fontSize: 18, fontWeight: 800, color: isDark ? '#ffffff' : '#065f46', margin: '0 0 8px' }}>
                  Đã Gửi Thành Công!
                </h3>
                <p style={{ color: isDark ? '#cbd5e1' : '#047857', fontSize: 14, margin: '0 0 16px' }}>
                  Cảm ơn bạn đã liên hệ. Đội ngũ Vegist sẽ phản hồi trong thời gian sớm nhất.
                </p>
                <Button
                  onClick={() => setSubmitted(false)}
                  style={{
                    borderRadius: 20,
                    fontWeight: 600,
                  }}
                >
                  Gửi tin nhắn khác
                </Button>
              </div>
            ) : (
              <Form form={form} layout="vertical" onFinish={handleSubmit}>
                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 16 }}>
                  <Form.Item
                    name="fullName"
                    label={<span style={{ fontWeight: 600 }}>Họ và tên</span>}
                    rules={[{ required: true, message: 'Vui lòng nhập họ và tên' }]}
                  >
                    <Input placeholder="Nguyễn Văn A" style={{ height: 42, borderRadius: 8 }} />
                  </Form.Item>

                  <Form.Item
                    name="phoneNumber"
                    label={<span style={{ fontWeight: 600 }}>Số điện thoại</span>}
                    rules={[
                      { required: true, message: 'Vui lòng nhập số điện thoại' },
                      { pattern: /^[0-9]+$/, message: 'Số điện thoại không hợp lệ' },
                    ]}
                  >
                    <Input placeholder="0912 345 678" style={{ height: 42, borderRadius: 8 }} />
                  </Form.Item>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 16 }}>
                  <Form.Item
                    name="email"
                    label={<span style={{ fontWeight: 600 }}>Email</span>}
                    rules={[{ type: 'email', message: 'Email không hợp lệ' }]}
                  >
                    <Input placeholder="email@example.com" style={{ height: 42, borderRadius: 8 }} />
                  </Form.Item>

                  <Form.Item
                    name="subject"
                    label={<span style={{ fontWeight: 600 }}>Chủ đề</span>}
                    initialValue="order"
                  >
                    <Select style={{ height: 42 }}>
                      <Option value="order">Hỗ trợ đơn hàng & Giao hàng</Option>
                      <Option value="coop">Hợp tác nhà cung cấp / Nông hộ</Option>
                      <Option value="wholesale">Đặt hàng số lượng lớn (B2B)</Option>
                      <Option value="feedback">Góp ý chất lượng dịch vụ</Option>
                    </Select>
                  </Form.Item>
                </div>

                <Form.Item
                  name="message"
                  label={<span style={{ fontWeight: 600 }}>Nội dung tin nhắn</span>}
                  rules={[{ required: true, message: 'Vui lòng nhập nội dung cần hỗ trợ' }]}
                >
                  <TextArea rows={4} placeholder="Nhập chi tiết yêu cầu của bạn..." style={{ borderRadius: 8 }} />
                </Form.Item>

                <Form.Item style={{ marginBottom: 0 }}>
                  <Button
                    type="primary"
                    htmlType="submit"
                    loading={submitting}
                    icon={<SendOutlined />}
                    style={{
                      backgroundColor: STOREFRONT_COLORS.primary,
                      borderColor: STOREFRONT_COLORS.primary,
                      height: 46,
                      borderRadius: 24,
                      padding: '0 32px',
                      fontWeight: 700,
                      fontSize: 14,
                    }}
                  >
                    GỬI LIÊN HỆ
                  </Button>
                </Form.Item>
              </Form>
            )}
          </div>

          {/* Showroom Visual & Hours */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {/* Showroom Photo Card */}
            <div
              style={{
                borderRadius: 16,
                overflow: 'hidden',
                backgroundColor: isDark ? '#1e293b' : '#ffffff',
                border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
                boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
              }}
            >
              <img
                src="https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80"
                alt="Showroom Nông Sản Vegist"
                style={{ width: '100%', height: 220, objectFit: 'cover' }}
              />
              <div style={{ padding: '20px 24px' }}>
                <h3 style={{ fontSize: 17, fontWeight: 800, margin: '0 0 6px', color: isDark ? '#ffffff' : '#222222' }}>
                  Showroom Trực Tiếp Vegist Organic
                </h3>
                <p style={{ fontSize: 13, color: isDark ? '#94a3b8' : '#666666', margin: 0, lineHeight: 1.5 }}>
                  Ghé thăm không gian mua sắm nông sản hữu cơ với quầy rau củ lạnh tươi rói, máy ép lạnh tại chỗ và đội ngũ tư vấn thực phẩm sạch tận tâm.
                </p>
              </div>
            </div>

            {/* Business Hours Box */}
            <div
              style={{
                backgroundColor: isDark ? '#1e293b' : '#ffffff',
                borderRadius: 16,
                padding: '24px 24px',
                border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                <ClockCircleOutlined style={{ fontSize: 18, color: STOREFRONT_COLORS.primary }} />
                <h4 style={{ fontSize: 15, fontWeight: 800, margin: 0, color: isDark ? '#ffffff' : '#222222' }}>
                  Thời Gian Phục Vụ
                </h4>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: isDark ? '#cbd5e1' : '#444444' }}>
                  <span>Thứ Hai – Thứ Sáu:</span>
                  <strong>06:30 – 21:30</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: isDark ? '#cbd5e1' : '#444444' }}>
                  <span>Thứ Bảy & Chủ Nhật:</span>
                  <strong>06:00 – 22:00</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: STOREFRONT_COLORS.secondary }}>
                  <span>Giao hàng trực tuyến:</span>
                  <strong>24/7 (Giao trong 2h)</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4. Frequently Asked Questions */}
        <div
          style={{
            backgroundColor: isDark ? '#1e293b' : '#ffffff',
            borderRadius: 16,
            padding: isMobile ? '24px 20px' : '36px 36px',
            border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <QuestionCircleOutlined style={{ fontSize: 20, color: STOREFRONT_COLORS.primary }} />
            <h3
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: 22,
                fontWeight: 900,
                color: isDark ? '#ffffff' : '#222222',
                margin: 0,
              }}
            >
              Câu Hỏi Thường Gặp
            </h3>
          </div>
          <Collapse items={faqItems} defaultActiveKey={['1']} />
        </div>
      </div>
    </div>
  );
};

export default ContactPage;
