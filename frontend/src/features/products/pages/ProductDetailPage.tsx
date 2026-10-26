import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Breadcrumb,
  Button,
  Tabs,
  Rate,
  Input,
  message,
  Grid,
  Image,
  Tag,
  Divider,
} from 'antd';
import {
  ShoppingCartOutlined,
  HeartOutlined,
  HeartFilled,
  CheckCircleOutlined,
  ThunderboltOutlined,
  SafetyCertificateOutlined,
  SyncOutlined,
  CarOutlined,
} from '@ant-design/icons';
import { useGetProductByIdQuery, useGetProductsQuery } from '../productApi';
import type { ProductDto } from '../types';
import { ProductCard } from '../../../components/storefront/ProductCard';
import { QuickViewModal } from '../../../components/storefront/QuickViewModal';
import { StarRating } from '../../../components/storefront/StarRating';
import { STOREFRONT_COLORS } from '../../../components/storefront/tokens';
import { useTheme } from '../../../context/ThemeContext';
import { useFlyToCart } from '../../../context/FlyToCartContext';
import { useAppDispatch } from '../../../store/hooks';
import { addToCart, setCheckoutOpen } from '../../cart/cartSlice';

const { TextArea } = Input;
const { useBreakpoint } = Grid;

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { isDark } = useTheme();
  const screens = useBreakpoint();
  const isMobile = screens.md === false;
  const dispatch = useAppDispatch();
  const { triggerFlyToCart } = useFlyToCart();

  const productId = Number(id);
  const { data: product, isLoading, isError } = useGetProductByIdQuery(productId, { skip: !productId });
  const { data: allProducts = [] } = useGetProductsQuery({ isActive: true });

  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<ProductDto | null>(null);

  // Review form states
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewName, setReviewName] = useState('');
  const [reviewContent, setReviewContent] = useState('');
  const [userReviews, setUserReviews] = useState([
    {
      id: 1,
      author: 'Nguyễn Thanh Hằng',
      rating: 5,
      date: 'Hôm qua lúc 14:20',
      comment: 'Rau rất tươi, cuống còn tươi rói như vừa hái tại vườn. Đóng gói cẩn thận có túi giữ ẩm, giao hàng trong 2 tiếng đúng như cam kết. Chắc chắn sẽ ủng hộ Vegist dài dài!',
    },
    {
      id: 2,
      author: 'Trần Minh Đức',
      rating: 5,
      date: '2 ngày trước',
      comment: 'Nông sản hữu cơ chuẩn ăn có vị ngọt thanh tự nhiên rất khác biệt so với mua ngoài chợ. Cả nhà mình ai cũng khen ngon và yên tâm về nguồn gốc VietGAP.',
    },
    {
      id: 3,
      author: 'Lê Thu Trang',
      rating: 4,
      date: '4 ngày trước',
      comment: 'Sản phẩm tươi ngon, giá hợp lý cho dòng hữu cơ. Shipper thân thiện nhiệt tình.',
    },
  ]);

  const formatMoney = (val: number) => {
    return new Intl.NumberFormat('vi-VN').format(val) + ' ₫';
  };

  const handleAddToCart = (e?: React.MouseEvent) => {
    if (!product) return;
    if (e && product.imageUrl) {
      triggerFlyToCart(e, product.imageUrl);
    }
    dispatch(
      addToCart({
        item: {
          productId: product.id,
          sku: product.sku,
          name: product.name,
          sellingPrice: product.sellingPrice,
          categoryName: product.categoryName,
          imageUrl: product.imageUrl,
        },
        quantity,
      })
    );
    message.success(`Đã thêm ${quantity} ${product.unit || 'Kg'} ${product.name} vào giỏ hàng`);
  };

  const handleAddToCartRelated = (p: ProductDto, qty = 1, e?: React.MouseEvent) => {
    if (e && p.imageUrl) {
      e.stopPropagation();
      triggerFlyToCart(e, p.imageUrl);
    }
    dispatch(
      addToCart({
        item: {
          productId: p.id,
          sku: p.sku,
          name: p.name,
          sellingPrice: p.sellingPrice,
          categoryName: p.categoryName,
          imageUrl: p.imageUrl,
        },
        quantity: qty,
      })
    );
    message.success(`Đã thêm ${qty} ${p.unit || 'Kg'} ${p.name} vào giỏ hàng`);
  };

  const handleBuyNow = () => {
    if (!product) return;
    dispatch(
      addToCart({
        item: {
          productId: product.id,
          sku: product.sku,
          name: product.name,
          sellingPrice: product.sellingPrice,
          categoryName: product.categoryName,
          imageUrl: product.imageUrl,
        },
        quantity,
      })
    );
    dispatch(setCheckoutOpen(true));
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewName.trim() || !reviewContent.trim()) {
      message.error('Vui lòng nhập tên và nội dung nhận xét của bạn.');
      return;
    }

    const newRev = {
      id: Date.now(),
      author: reviewName.trim(),
      rating: reviewRating,
      date: 'Vừa xong',
      comment: reviewContent.trim(),
    };

    setUserReviews([newRev, ...userReviews]);
    setReviewName('');
    setReviewContent('');
    message.success('Cảm ơn bạn đã gửi đánh giá! Nhận xét của bạn đã được ghi nhận.');
  };

  if (isLoading) {
    return (
      <div style={{ maxWidth: 1320, margin: '40px auto', padding: '0 24px', textAlign: 'center' }}>
        <div style={{ fontSize: 16, color: STOREFRONT_COLORS.primary, fontWeight: 600 }}>
          Đang tải thông tin sản phẩm...
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div style={{ maxWidth: 1320, margin: '60px auto', padding: '0 24px', textAlign: 'center' }}>
        <h2 style={{ color: '#eb001b', marginBottom: 12 }}>Không tìm thấy sản phẩm!</h2>
        <p style={{ color: '#666666', marginBottom: 24 }}>Sản phẩm bạn đang tìm kiếm có thể đã ngừng kinh doanh hoặc không tồn tại.</p>
        <Link to="/shop">
          <Button type="primary" style={{ backgroundColor: STOREFRONT_COLORS.primary }}>
            Quay lại Cửa hàng
          </Button>
        </Link>
      </div>
    );
  }

  const originalPrice = product.sellingPrice * 1.25;
  const currentImage = selectedImage || product.imageUrl || 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=700&q=80';

  const galleryThumbnails = [
    currentImage,
    'https://images.unsplash.com/photo-1610348725531-843dff563e2c?w=500&q=80',
    'https://images.unsplash.com/photo-1566385101042-1a0aa0c1268c?w=500&q=80',
    'https://images.unsplash.com/photo-1518843875459-f738682238a6?w=500&q=80',
  ];

  // Related products from same category
  const relatedProducts = allProducts
    .filter((p) => p.categoryId === product.categoryId && p.id !== product.id)
    .slice(0, 4);

  return (
    <div style={{ minHeight: '100vh', backgroundColor: isDark ? '#0f172a' : '#faf8f5', paddingBottom: 60 }}>
      {/* ==========================================================
          1. BREADCRUMBS
         ========================================================== */}
      <div
        style={{
          backgroundColor: isDark ? '#090d16' : '#f4eee4',
          borderBottom: isDark ? '1px solid #1e293b' : '1px solid #ece7dd',
          padding: '16px 24px',
        }}
      >
        <div style={{ maxWidth: 1320, margin: '0 auto' }}>
          <Breadcrumb
            separator=">"
            items={[
              { title: <Link to="/" style={{ color: STOREFRONT_COLORS.primary, fontWeight: 600 }}>Trang chủ</Link> },
              { title: <Link to="/shop" style={{ color: STOREFRONT_COLORS.primary, fontWeight: 600 }}>Cửa hàng</Link> },
              { title: <Link to={`/shop?category=${product.categoryId}`} style={{ color: isDark ? '#cbd5e1' : '#555555' }}>{product.categoryName || 'Nông sản'}</Link> },
              { title: <span style={{ fontWeight: 700, color: isDark ? '#f8fafc' : '#222222' }}>{product.name}</span> },
            ]}
          />
        </div>
      </div>

      {/* ==========================================================
          2. MAIN PRODUCT DETAIL SECTION (2 COLUMNS)
         ========================================================== */}
      <div style={{ maxWidth: 1320, margin: '36px auto 0', padding: '0 24px' }}>
        <div
          style={{
            backgroundColor: isDark ? '#1e293b' : '#ffffff',
            borderRadius: 16,
            padding: isMobile ? '20px 16px' : '40px 40px',
            border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.03)',
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
            gap: isMobile ? 32 : 56,
          }}
        >
          {/* Left Column: Image Gallery */}
          <div>
            <div
              style={{
                position: 'relative',
                borderRadius: 12,
                overflow: 'hidden',
                backgroundColor: isDark ? '#0f172a' : '#f8f9fa',
                border: isDark ? '1px solid #334155' : '1px solid #f0ede6',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: isMobile ? 320 : 440,
                marginBottom: 16,
              }}
            >
              {/* Badges */}
              <div style={{ position: 'absolute', top: 16, left: 16, zIndex: 2, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <span
                  style={{
                    backgroundColor: STOREFRONT_COLORS.secondary,
                    color: '#ffffff',
                    fontSize: 11,
                    fontWeight: 800,
                    padding: '4px 10px',
                    borderRadius: 4,
                  }}
                >
                  -20% OFF
                </span>
                <span
                  style={{
                    backgroundColor: '#0284c7',
                    color: '#ffffff',
                    fontSize: 11,
                    fontWeight: 800,
                    padding: '4px 10px',
                    borderRadius: 4,
                  }}
                >
                  VietGAP Certified
                </span>
              </div>

              <Image
                src={currentImage}
                alt={product.name}
                style={{
                  maxHeight: isMobile ? 300 : 400,
                  maxWidth: '100%',
                  objectFit: 'contain',
                }}
              />
            </div>

            {/* Thumbnail Strip */}
            <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 6 }}>
              {galleryThumbnails.map((thumbUrl, idx) => {
                const isActive = (selectedImage || product.imageUrl) === thumbUrl;
                return (
                  <div
                    key={idx}
                    onClick={() => setSelectedImage(thumbUrl)}
                    style={{
                      width: 72,
                      height: 72,
                      borderRadius: 8,
                      overflow: 'hidden',
                      border: `2px solid ${isActive ? STOREFRONT_COLORS.primary : isDark ? '#334155' : '#e2ddd5'}`,
                      cursor: 'pointer',
                      flexShrink: 0,
                      backgroundColor: isDark ? '#0f172a' : '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 4,
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <img src={thumbUrl} alt={`thumbnail-${idx}`} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                  </div>
                );
              })}
            </div>

            {/* Trust Features Bar */}
            <div
              style={{
                marginTop: 28,
                padding: '16px 20px',
                borderRadius: 10,
                backgroundColor: isDark ? '#0f172a' : '#fcfaf6',
                border: isDark ? '1px solid #334155' : '1px solid #f0ede6',
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)',
                gap: 14,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <CarOutlined style={{ fontSize: 18, color: STOREFRONT_COLORS.primary }} />
                <span style={{ fontSize: 12.5, fontWeight: 600, color: isDark ? '#cbd5e1' : '#444444' }}>
                  Giao nhanh 2h (nội thành)
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <SafetyCertificateOutlined style={{ fontSize: 18, color: STOREFRONT_COLORS.secondary }} />
                <span style={{ fontSize: 12.5, fontWeight: 600, color: isDark ? '#cbd5e1' : '#444444' }}>
                  100% Không hóa chất
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <SyncOutlined style={{ fontSize: 18, color: '#0284c7' }} />
                <span style={{ fontSize: 12.5, fontWeight: 600, color: isDark ? '#cbd5e1' : '#444444' }}>
                  Đổi trả 24h nếu dập nát
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <CheckCircleOutlined style={{ fontSize: 18, color: '#eab308' }} />
                <span style={{ fontSize: 12.5, fontWeight: 600, color: isDark ? '#cbd5e1' : '#444444' }}>
                  Chứng nhận VietGAP sạch
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Purchasing & Specifications */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: STOREFRONT_COLORS.secondary, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>
              {product.categoryName || 'Organic Farm'}
            </div>

            <h1
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: isMobile ? 24 : 32,
                fontWeight: 900,
                color: isDark ? '#ffffff' : '#222222',
                margin: '0 0 12px 0',
                lineHeight: 1.25,
              }}
            >
              {product.name}
            </h1>

            {/* Rating & Sold count */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <StarRating count={5} size={14} />
                <span style={{ fontSize: 13, fontWeight: 700, color: isDark ? '#f8fafc' : '#222222' }}>
                  4.9
                </span>
              </div>
              <span style={{ color: isDark ? '#64748b' : '#cccccc' }}>|</span>
              <span style={{ fontSize: 13, color: isDark ? '#94a3b8' : '#666666' }}>
                <strong>{userReviews.length + 25}</strong> đánh giá
              </span>
              <span style={{ color: isDark ? '#64748b' : '#cccccc' }}>|</span>
              <span style={{ fontSize: 13, color: isDark ? '#94a3b8' : '#666666' }}>
                Đã bán <strong>168+</strong>
              </span>
            </div>

            {/* Price Box */}
            <div
              style={{
                backgroundColor: isDark ? '#0f172a' : '#fbf9f5',
                padding: '16px 20px',
                borderRadius: 12,
                border: isDark ? '1px solid #334155' : '1px solid #f0ede6',
                display: 'flex',
                alignItems: 'baseline',
                gap: 16,
                marginBottom: 20,
              }}
            >
              <span style={{ fontSize: 28, fontWeight: 900, color: STOREFRONT_COLORS.primary }}>
                {formatMoney(product.sellingPrice)}
              </span>
              <span style={{ fontSize: 16, color: '#999999', textDecoration: 'line-through' }}>
                {formatMoney(originalPrice)}
              </span>
              <span
                style={{
                  backgroundColor: '#fee2e2',
                  color: '#cb4b27',
                  fontSize: 12,
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: 12,
                }}
              >
                Tiết kiệm 20%
              </span>
              <span style={{ marginLeft: 'auto', fontSize: 13, color: isDark ? '#94a3b8' : '#777777' }}>
                Đơn vị: <strong>{product.unit || 'Kg'}</strong>
              </span>
            </div>

            {/* Product Meta List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5, color: isDark ? '#cbd5e1' : '#555555', marginBottom: 24 }}>
              <div>
                <span style={{ fontWeight: 600, color: isDark ? '#f8fafc' : '#222222', minWidth: 120, display: 'inline-block' }}>
                  Xuất xứ:
                </span>
                <span>Nông trại hữu cơ Vegist (Lâm Đồng & Mộc Châu)</span>
              </div>
              <div>
                <span style={{ fontWeight: 600, color: isDark ? '#f8fafc' : '#222222', minWidth: 120, display: 'inline-block' }}>
                  Tiêu chuẩn:
                </span>
                <span style={{ color: STOREFRONT_COLORS.secondary, fontWeight: 700 }}>
                  VietGAP - 100% An toàn sinh học
                </span>
              </div>
              <div>
                <span style={{ fontWeight: 600, color: isDark ? '#f8fafc' : '#222222', minWidth: 120, display: 'inline-block' }}>
                  Mã vạch / SKU:
                </span>
                <span>{product.barcode || `VG-89300${product.id}`}</span>
              </div>
              <div>
                <span style={{ fontWeight: 600, color: isDark ? '#f8fafc' : '#222222', minWidth: 120, display: 'inline-block' }}>
                  Tình trạng kho:
                </span>
                <Tag color="success" style={{ fontWeight: 600, borderRadius: 4 }}>
                  Còn hàng tươi thu hoạch trong ngày
                </Tag>
              </div>
            </div>

            <Divider style={{ margin: '12px 0 24px' }} />

            {/* Quantity Selector & Action Buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: isDark ? '#f8fafc' : '#222222' }}>
                  Số lượng ({product.unit || 'Kg'}):
                </span>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    border: isDark ? '1px solid #334155' : '1px solid #dcd7ce',
                    borderRadius: 24,
                    overflow: 'hidden',
                    backgroundColor: isDark ? '#0f172a' : '#ffffff',
                  }}
                >
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    style={{
                      width: 38,
                      height: 38,
                      border: 'none',
                      backgroundColor: 'transparent',
                      color: isDark ? '#ffffff' : '#222222',
                      fontSize: 16,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    -
                  </button>
                  <span
                    style={{
                      width: 44,
                      textAlign: 'center',
                      fontSize: 14,
                      fontWeight: 700,
                      color: isDark ? '#ffffff' : '#222222',
                    }}
                  >
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    style={{
                      width: 38,
                      height: 38,
                      border: 'none',
                      backgroundColor: 'transparent',
                      color: isDark ? '#ffffff' : '#222222',
                      fontSize: 16,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    +
                  </button>
                </div>

                <span style={{ fontSize: 13, color: isDark ? '#94a3b8' : '#777777' }}>
                  = <strong>{formatMoney(product.sellingPrice * quantity)}</strong>
                </span>
              </div>

              {/* Action Buttons: Add to Cart + Buy Now + Wishlist */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <Button
                  type="primary"
                  size="large"
                  icon={<ShoppingCartOutlined />}
                  onClick={handleAddToCart}
                  style={{
                    backgroundColor: STOREFRONT_COLORS.primary,
                    borderColor: STOREFRONT_COLORS.primary,
                    borderRadius: 28,
                    height: 48,
                    padding: '0 28px',
                    fontWeight: 700,
                    fontSize: 14,
                    boxShadow: '0 4px 14px rgba(203, 75, 39, 0.3)',
                    flex: 1,
                  }}
                >
                  Thêm vào giỏ hàng
                </Button>

                <Button
                  size="large"
                  icon={<ThunderboltOutlined />}
                  onClick={handleBuyNow}
                  style={{
                    backgroundColor: STOREFRONT_COLORS.secondary,
                    borderColor: STOREFRONT_COLORS.secondary,
                    color: '#ffffff',
                    borderRadius: 28,
                    height: 48,
                    padding: '0 28px',
                    fontWeight: 700,
                    fontSize: 14,
                    flex: 1,
                  }}
                >
                  Mua ngay
                </Button>

                <Button
                  size="large"
                  icon={isWishlisted ? <HeartFilled style={{ color: STOREFRONT_COLORS.primary }} /> : <HeartOutlined />}
                  onClick={() => setIsWishlisted(!isWishlisted)}
                  style={{
                    borderRadius: 28,
                    width: 48,
                    height: 48,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* ==========================================================
            3. DETAILED INFORMATION TABS
           ========================================================== */}
        <div
          style={{
            marginTop: 40,
            backgroundColor: isDark ? '#1e293b' : '#ffffff',
            borderRadius: 16,
            padding: isMobile ? '20px 16px' : '32px 40px',
            border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
          }}
        >
          <Tabs
            defaultActiveKey="description"
            items={[
              {
                key: 'description',
                label: <span style={{ fontSize: 15, fontWeight: 700 }}>Mô Tả & Canh Tác Hữu Cơ</span>,
                children: (
                  <div style={{ lineHeight: 1.8, fontSize: 14.5, color: isDark ? '#cbd5e1' : '#444444', paddingTop: 12 }}>
                    <p>
                      <strong>{product.name}</strong> được gieo trồng và chăm sóc tại nông trường hữu cơ Vegist theo chu trình khép kín Farm-to-Table. Cây được nuôi dưỡng hoàn toàn bằng phân ủ vi sinh tự nhiên, nguồn nước ngầm thanh khiết từ cao nguyên và kiểm soát sâu bọ bằng biện pháp sinh học tự nhiên, hoàn toàn <strong>không tồn dư thuốc bảo vệ thực vật</strong> và <strong>không chất bảo quản</strong>.
                    </p>
                    <h4 style={{ color: isDark ? '#ffffff' : '#222222', fontSize: 16, margin: '20px 0 10px' }}>
                      Giá trị dinh dưỡng nổi bật:
                    </h4>
                    <ul style={{ paddingLeft: 20 }}>
                      <li>Dồi dào vitamin C, vitamin A và chất chống oxy hóa tự nhiên giúp tăng cường hệ miễn dịch.</li>
                      <li>Hàm lượng chất xơ dồi dào hỗ trợ hệ tiêu hóa khỏe mạnh và thanh lọc cơ thể.</li>
                      <li>Cung cấp khoáng chất thiết yếu (Kali, Magie, Canxi) giúp duy trì vóc dáng và làn da tươi tắn.</li>
                    </ul>
                  </div>
                ),
              },
              {
                key: 'guide',
                label: <span style={{ fontSize: 15, fontWeight: 700 }}>Hướng Dẫn Bảo Quản & Chế Biến</span>,
                children: (
                  <div style={{ lineHeight: 1.8, fontSize: 14.5, color: isDark ? '#cbd5e1' : '#444444', paddingTop: 12 }}>
                    <h4 style={{ color: isDark ? '#ffffff' : '#222222', fontSize: 16, marginBottom: 8 }}>
                      Cách bảo quản giữ trọn độ tươi:
                    </h4>
                    <p>
                      - Để nông sản trong túi giấy hoặc hộp đục lỗ thoáng khí trong ngăn mát tủ lạnh (nhiệt độ từ 4°C – 8°C).<br />
                      - Không nên rửa nước trước khi cất tủ lạnh, chỉ rửa ngay trước khi đem đi chế biến để tránh độ ẩm làm ủng lá.<br />
                      - Thời gian sử dụng tốt nhất: Trong vòng 3 – 5 ngày kể từ ngày nhận hàng.
                    </p>
                    <h4 style={{ color: isDark ? '#ffffff' : '#222222', fontSize: 16, margin: '20px 0 8px' }}>
                      Gợi ý món ăn ngon mỗi ngày:
                    </h4>
                    <p>
                      - Dùng làm nguyên liệu tươi sống cho các món Salad thanh mát cùng sốt giấm táo mè rang.<br />
                      - Xào tỏi hoặc nấu súp canh hầm bổ dưỡng cho cả gia đình.<br />
                      - Ép nước nguyên chất kết hợp cùng táo và cần tây để tạo nên thức uống Detox giàu năng lượng.
                    </p>
                  </div>
                ),
              },
              {
                key: 'reviews',
                label: (
                  <span style={{ fontSize: 15, fontWeight: 700 }}>
                    Đánh Giá Của Khách Hàng ({userReviews.length})
                  </span>
                ),
                children: (
                  <div style={{ paddingTop: 16 }}>
                    {/* Review List */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginBottom: 36 }}>
                      {userReviews.map((rev) => (
                        <div
                          key={rev.id}
                          style={{
                            padding: '16px 20px',
                            borderRadius: 12,
                            backgroundColor: isDark ? '#0f172a' : '#faf8f5',
                            border: isDark ? '1px solid #334155' : '1px solid #f0ede6',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <div
                                style={{
                                  width: 36,
                                  height: 36,
                                  borderRadius: '50%',
                                  backgroundColor: STOREFRONT_COLORS.primary,
                                  color: '#ffffff',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontWeight: 700,
                                  fontSize: 13,
                                }}
                              >
                                {rev.author.slice(0, 2).toUpperCase()}
                              </div>
                              <div>
                                <div style={{ fontWeight: 700, color: isDark ? '#ffffff' : '#222222', fontSize: 14 }}>
                                  {rev.author}
                                </div>
                                <div style={{ fontSize: 11, color: isDark ? '#94a3b8' : '#888888' }}>{rev.date}</div>
                              </div>
                            </div>
                            <Rate disabled value={rev.rating} style={{ fontSize: 13, color: '#f59e0b' }} />
                          </div>
                          <p style={{ margin: 0, fontSize: 13.5, color: isDark ? '#cbd5e1' : '#444444', lineHeight: 1.6 }}>
                            {rev.comment}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Submit Review Form */}
                    <div
                      style={{
                        padding: '24px 28px',
                        borderRadius: 12,
                        backgroundColor: isDark ? '#090d16' : '#f7f4ee',
                        border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
                      }}
                    >
                      <h4 style={{ fontSize: 16, fontWeight: 800, color: isDark ? '#ffffff' : '#222222', margin: '0 0 16px 0' }}>
                        Gửi Đánh Giá Của Bạn Về Sản Phẩm
                      </h4>
                      <form onSubmit={handleSubmitReview} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        <div>
                          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6, color: isDark ? '#cbd5e1' : '#333333' }}>
                            Đánh giá số sao:
                          </label>
                          <Rate value={reviewRating} onChange={setReviewRating} style={{ color: '#f59e0b' }} />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6, color: isDark ? '#cbd5e1' : '#333333' }}>
                            Họ và tên của bạn:
                          </label>
                          <Input
                            placeholder="Nhập tên của bạn..."
                            value={reviewName}
                            onChange={(e) => setReviewName(e.target.value)}
                            style={{ borderRadius: 8, height: 40 }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6, color: isDark ? '#cbd5e1' : '#333333' }}>
                            Nội dung nhận xét:
                          </label>
                          <TextArea
                            rows={3}
                            placeholder="Chia sẻ trải nghiệm về độ tươi ngon, chất lượng giao hàng..."
                            value={reviewContent}
                            onChange={(e) => setReviewContent(e.target.value)}
                            style={{ borderRadius: 8 }}
                          />
                        </div>
                        <div>
                          <Button
                            type="primary"
                            htmlType="submit"
                            style={{
                              backgroundColor: STOREFRONT_COLORS.primary,
                              borderColor: STOREFRONT_COLORS.primary,
                              borderRadius: 20,
                              height: 40,
                              padding: '0 28px',
                              fontWeight: 700,
                            }}
                          >
                            Gửi nhận xét
                          </Button>
                        </div>
                      </form>
                    </div>
                  </div>
                ),
              },
            ]}
          />
        </div>

        {/* ==========================================================
            4. RELATED PRODUCTS
           ========================================================== */}
        {relatedProducts.length > 0 && (
          <div style={{ marginTop: 50 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
              <div>
                <span style={{ fontSize: 13, fontWeight: 700, color: STOREFRONT_COLORS.secondary, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Gợi Ý Cùng Danh Mục
                </span>
                <h3
                  style={{
                    fontFamily: "'Playfair Display', Georgia, serif",
                    fontSize: 24,
                    fontWeight: 900,
                    margin: '4px 0 0',
                    color: isDark ? '#ffffff' : '#222222',
                  }}
                >
                  Sản Phẩm Tương Tự
                </h3>
              </div>
              <Link to={`/shop?category=${product.categoryId}`} style={{ color: STOREFRONT_COLORS.primary, fontWeight: 700, textDecoration: 'none' }}>
                Xem tất cả &gt;
              </Link>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)',
                gap: isMobile ? 12 : 20,
              }}
            >
              {relatedProducts.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  onAddToCart={(prod, e) => handleAddToCartRelated(prod, 1, e)}
                  onQuickView={(prod) => setQuickViewProduct(prod)}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Quick View Modal */}
      <QuickViewModal
        product={quickViewProduct}
        open={!!quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={(prod, qty, e) => handleAddToCartRelated(prod, qty, e)}
      />
    </div>
  );
};

export default ProductDetailPage;
