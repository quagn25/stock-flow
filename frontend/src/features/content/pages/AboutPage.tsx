import React from 'react';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { Link } from 'react-router-dom';
import { Breadcrumb, Button, Grid } from 'antd';
import {
  CheckCircleOutlined,
  SafetyCertificateOutlined,
  CarOutlined,
  HeartOutlined,
  ArrowRightOutlined,
  EnvironmentOutlined,
} from '@ant-design/icons';
import { STOREFRONT_COLORS } from '../../../components/storefront/tokens';
import { useTheme } from '../../../context/ThemeContext';

const { useBreakpoint } = Grid;

export const AboutPage: React.FC = () => {
  useDocumentTitle('Về Chúng Tôi - Câu Chuyện Nông Trại Hữu Cơ Vegist');
  const { isDark } = useTheme();
  const screens = useBreakpoint();
  const isMobile = screens.md === false;

  const stats = [
    { value: '100+', label: 'Nông sản sạch theo mùa' },
    { value: '50+', label: 'Nông hộ hợp tác bền vững' },
    { value: '15.000+', label: 'Khách hàng tin tưởng' },
    { value: '2 Giờ', label: 'Giao nhanh nội thành' },
  ];

  const processSteps = [
    {
      step: '01',
      title: 'Hạt Giống Thuần Chủng',
      desc: 'Tuyển chọn giống rau củ bản địa và nhập khẩu F1 chất lượng cao, cam kết 100% không biến đổi gen (Non-GMO).',
      icon: <SafetyCertificateOutlined style={{ fontSize: 24, color: STOREFRONT_COLORS.primary }} />,
    },
    {
      step: '02',
      title: 'Đất Sạch & Nước Ngầm',
      desc: 'Canh tác trên thổ nhưỡng cao nguyên giàu khoáng chất, sử dụng nguồn nước ngầm kiểm định và phân ủ hữu cơ vi sinh.',
      icon: <EnvironmentOutlined style={{ fontSize: 24, color: STOREFRONT_COLORS.secondary }} />,
    },
    {
      step: '03',
      title: 'Thu Hoạch Tinh Mơ',
      desc: 'Nông sản được thu hái thủ công từ 4h - 6h sáng khi lá còn đọng sương mai, giữ trọn độ giòn ngọt và enzyme tự nhiên.',
      icon: <HeartOutlined style={{ fontSize: 24, color: '#f59e0b' }} />,
    },
    {
      step: '04',
      title: 'Chuỗi Lạnh & Giao 2H',
      desc: 'Phân loại, bọc túi thoáng khí và vận chuyển trong thùng bảo ôn lạnh, trao tận tay khách hàng trong vòng 2 giờ.',
      icon: <CarOutlined style={{ fontSize: 24, color: '#0284c7' }} />,
    },
  ];

  const team = [
    {
      name: 'Kỹ sư Mai Lan',
      role: 'Trưởng ban Canh tác Vegist Farm',
      image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&q=80',
      exp: '12 năm kinh nghiệm nông nghiệp vi sinh Đà Lạt',
    },
    {
      name: 'Bác Sáu Thuận',
      role: 'Đại diện Hợp tác xã Rau củ Mộc Châu',
      image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80',
      exp: '25 năm gắn bó với đất và giống rau ôn đới',
    },
    {
      name: 'TS. Nguyễn Văn Hùng',
      role: 'Cố vấn Chứng nhận VietGAP & VSATTP',
      image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80',
      exp: 'Chuyên gia Viện Khoa học Nông nghiệp',
    },
  ];

  return (
    <div style={{ minHeight: '100vh', backgroundColor: isDark ? '#0f172a' : '#faf8f5', paddingBottom: 80 }}>
      {/* 1. Breadcrumbs & Hero Banner */}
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
              { title: <span style={{ color: isDark ? '#94a3b8' : '#666666' }}>Về chúng tôi</span> },
            ]}
          />
          <div style={{ marginTop: 16 }}>
            <span style={{ fontSize: 13, fontWeight: 800, color: STOREFRONT_COLORS.secondary, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Về Chúng Tôi
            </span>
            <h1
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: isMobile ? 28 : 38,
                fontWeight: 900,
                color: isDark ? '#ffffff' : '#222222',
                margin: '6px 0 10px',
                lineHeight: 1.25,
              }}
            >
              Hành Trình Mang Nông Sản Sạch <span style={{ fontStyle: 'italic', color: STOREFRONT_COLORS.primary }}>Từ Nông Trại Đến Bàn Ăn</span>
            </h1>
            <p style={{ color: isDark ? '#94a3b8' : '#666666', fontSize: 15, maxWidth: 700, margin: 0, lineHeight: 1.6 }}>
              Vegist ra đời với một khát vọng giản dị: Mọi gia đình Việt đều được thưởng thức những bữa cơm thơm ngon, an tâm với từng ngọn rau, củ quả tươi sạch không hóa chất.
            </p>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1320, margin: '40px auto 0', padding: '0 24px' }}>
        {/* 2. Brand Story 2-Column Showcase */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
            gap: isMobile ? 32 : 56,
            alignItems: 'center',
            marginBottom: 60,
          }}
        >
          <div>
            <div style={{ display: 'inline-block', backgroundColor: '#fee2e2', color: STOREFRONT_COLORS.primary, padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 800, marginBottom: 14 }}>
              KHỞI NGUỒN TỪ ĐẤT MẸ
            </div>
            <h2
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: isMobile ? 24 : 32,
                fontWeight: 800,
                color: isDark ? '#ffffff' : '#222222',
                lineHeight: 1.3,
                marginBottom: 18,
              }}
            >
              Chúng Tôi Tin Rằng Thực Phẩm Sạch Là Nền Tảng Của Hạnh Phúc
            </h2>
            <p style={{ color: isDark ? '#cbd5e1' : '#555555', fontSize: 14.5, lineHeight: 1.8, marginBottom: 16 }}>
              Bắt đầu từ một trang trại nhỏ 5 hecta tại cao nguyên Mộc Châu vào năm 2020, Vegist đã liên kết cùng hơn 50 hộ nông dân lành nghề tại Lâm Đồng, Sơn La và Đắk Lắk. Chúng tôi kiên định theo đuổi phương pháp canh tác vi sinh hữu cơ: nuôi dưỡng đất để đất nuôi cây, không đốt cháy giai đoạn bằng chất kích thích.
            </p>
            <p style={{ color: isDark ? '#cbd5e1' : '#555555', fontSize: 14.5, lineHeight: 1.8, marginBottom: 24 }}>
              Mỗi sản phẩm Vegist cung cấp ra thị trường đều có thể truy xuất nguồn gốc nông hộ, ngày gieo hạt và ngày thu hoạch rõ ràng. Chúng tôi không chỉ bán rau củ, chúng tôi trao gửi sự an tâm tuyệt đối cho sức khỏe của người thân bạn.
            </p>

            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <Link to="/shop">
                <Button
                  type="primary"
                  size="large"
                  icon={<ArrowRightOutlined />}
                  style={{
                    backgroundColor: STOREFRONT_COLORS.primary,
                    borderColor: STOREFRONT_COLORS.primary,
                    borderRadius: 24,
                    height: 44,
                    fontWeight: 700,
                    padding: '0 24px',
                  }}
                >
                  Khám phá cửa hàng
                </Button>
              </Link>
              <Link to="/contact">
                <Button
                  size="large"
                  style={{
                    borderRadius: 24,
                    height: 44,
                    fontWeight: 600,
                    padding: '0 24px',
                  }}
                >
                  Liên hệ hợp tác
                </Button>
              </Link>
            </div>
          </div>

          {/* Right Image Composition */}
          <div style={{ position: 'relative' }}>
            <div
              style={{
                borderRadius: 16,
                overflow: 'hidden',
                boxShadow: '0 16px 40px rgba(0,0,0,0.1)',
                border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
              }}
            >
              <img
                src="https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=800&q=80"
                alt="Nông trại Vegist"
                style={{ width: '100%', height: isMobile ? 280 : 420, objectFit: 'cover' }}
              />
            </div>
            {/* Floating Trust Badge */}
            <div
              style={{
                position: 'absolute',
                bottom: -20,
                left: isMobile ? 12 : -24,
                backgroundColor: isDark ? '#1e293b' : '#ffffff',
                border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
                padding: '16px 22px',
                borderRadius: 14,
                boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  backgroundColor: '#ecfdf5',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CheckCircleOutlined style={{ fontSize: 24, color: '#10b981' }} />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: 16, color: isDark ? '#ffffff' : '#222222' }}>
                  100% Chuẩn VietGAP
                </div>
                <div style={{ fontSize: 12, color: isDark ? '#94a3b8' : '#777777' }}>
                  Kiểm định tồn dư độc lập mỗi tháng
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Impact Stats Strip */}
        <div
          style={{
            backgroundColor: isDark ? '#1e293b' : '#ffffff',
            borderRadius: 16,
            padding: '32px 24px',
            border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
            boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
            display: 'grid',
            gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)',
            gap: 24,
            textAlign: 'center',
            marginBottom: 60,
          }}
        >
          {stats.map((s, idx) => (
            <div key={idx} style={{ padding: '8px 12px' }}>
              <div
                style={{
                  fontSize: isMobile ? 28 : 38,
                  fontWeight: 900,
                  color: STOREFRONT_COLORS.primary,
                  fontFamily: "'Playfair Display', Georgia, serif",
                  lineHeight: 1,
                  marginBottom: 8,
                }}
              >
                {s.value}
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: isDark ? '#cbd5e1' : '#666666' }}>
                {s.label}
              </div>
            </div>
          ))}
        </div>

        {/* 4. 4-Step Farm-To-Table Process */}
        <div style={{ marginBottom: 60 }}>
          <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 36px' }}>
            <span style={{ fontSize: 13, fontWeight: 800, color: STOREFRONT_COLORS.secondary, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Quy Trình Khép Kín
            </span>
            <h2
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: isMobile ? 24 : 32,
                fontWeight: 900,
                color: isDark ? '#ffffff' : '#222222',
                margin: '6px 0 10px',
              }}
            >
              Từ Nông Trại Xanh Đến Mâm Cơm Lành
            </h2>
            <p style={{ color: isDark ? '#94a3b8' : '#666666', fontSize: 14 }}>
              Chúng tôi kiểm soát nghiêm ngặt từng công đoạn để đảm bảo rau củ giữ nguyên vị ngọt thanh và độ giòn tươi khi đến tay bạn.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? '1fr' : 'repeat(4, 1fr)',
              gap: 20,
            }}
          >
            {processSteps.map((p, idx) => (
              <div
                key={idx}
                style={{
                  backgroundColor: isDark ? '#1e293b' : '#ffffff',
                  borderRadius: 14,
                  padding: '24px 20px',
                  border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                  position: 'relative',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 12,
                      backgroundColor: isDark ? '#0f172a' : '#faf8f5',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {p.icon}
                  </div>
                  <span style={{ fontSize: 24, fontWeight: 900, color: isDark ? '#334155' : '#e8e2d5', fontFamily: 'monospace' }}>
                    {p.step}
                  </span>
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 800, color: isDark ? '#ffffff' : '#222222', margin: '0 0 8px' }}>
                  {p.title}
                </h3>
                <p style={{ fontSize: 13, color: isDark ? '#94a3b8' : '#666666', lineHeight: 1.6, margin: 0 }}>
                  {p.desc}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 5. Team / Farmers Showcase */}
        <div style={{ marginBottom: 60 }}>
          <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 36px' }}>
            <span style={{ fontSize: 13, fontWeight: 800, color: STOREFRONT_COLORS.secondary, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Đội Ngũ Tâm Huyết
            </span>
            <h2
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: isMobile ? 24 : 32,
                fontWeight: 900,
                color: isDark ? '#ffffff' : '#222222',
                margin: '6px 0 10px',
              }}
            >
              Những Người Gieo Mầm Tử Tế
            </h2>
            <p style={{ color: isDark ? '#94a3b8' : '#666666', fontSize: 14 }}>
              Gặp gỡ các kỹ sư và nông dân giàu kinh nghiệm đang ngày đêm chăm sóc từng luống rau xanh cho Vegist.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)',
              gap: 24,
            }}
          >
            {team.map((m, idx) => (
              <div
                key={idx}
                style={{
                  backgroundColor: isDark ? '#1e293b' : '#ffffff',
                  borderRadius: 14,
                  overflow: 'hidden',
                  border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                }}
              >
                <img src={m.image} alt={m.name} style={{ width: '100%', height: 260, objectFit: 'cover' }} />
                <div style={{ padding: '20px' }}>
                  <h3 style={{ fontSize: 17, fontWeight: 800, margin: '0 0 4px', color: isDark ? '#ffffff' : '#222222' }}>
                    {m.name}
                  </h3>
                  <div style={{ fontSize: 13, color: STOREFRONT_COLORS.primary, fontWeight: 700, marginBottom: 8 }}>
                    {m.role}
                  </div>
                  <p style={{ fontSize: 13, color: isDark ? '#94a3b8' : '#777777', margin: 0, lineHeight: 1.5 }}>
                    {m.exp}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 6. Bottom CTA Strip */}
        <div
          style={{
            background: 'linear-gradient(135deg, #cb4b27 0%, #9e3314 100%)',
            borderRadius: 16,
            padding: isMobile ? '36px 20px' : '48px 40px',
            color: '#ffffff',
            textAlign: 'center',
            boxShadow: '0 12px 30px rgba(203, 75, 39, 0.25)',
          }}
        >
          <h2
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: isMobile ? 24 : 34,
              fontWeight: 900,
              color: '#ffffff',
              margin: '0 0 12px',
            }}
          >
            Hãy Để Vegist Chăm Sóc Sức Khỏe Gia Đình Bạn
          </h2>
          <p style={{ fontSize: 15, opacity: 0.95, maxWidth: 600, margin: '0 auto 24px', lineHeight: 1.6 }}>
            Trải nghiệm độ giòn ngọt tự nhiên của rau củ thu hoạch sớm mai. Miễn phí vận chuyển cho đơn hàng đầu tiên từ 299.000₫!
          </p>
          <Link to="/shop">
            <Button
              size="large"
              style={{
                backgroundColor: '#ffffff',
                borderColor: '#ffffff',
                color: STOREFRONT_COLORS.primary,
                fontWeight: 800,
                borderRadius: 24,
                height: 48,
                padding: '0 32px',
                fontSize: 15,
              }}
            >
              MUA NÔNG SẢN TƯƠI NGAY
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AboutPage;
