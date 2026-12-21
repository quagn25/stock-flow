import React, { useState } from 'react';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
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
  SafetyCertificateFilled,
  SyncOutlined,
  CarOutlined,
} from '@ant-design/icons';
import { useGetProductByIdQuery, useGetProductsQuery } from '../productApi';
import { useGetProductReviewsQuery, useSubmitProductReviewMutation } from '../../reviews/reviewApi';
import type { ProductDto } from '../types';
import { ProductCard } from '../../../components/storefront/ProductCard';
import { QuickViewModal } from '../../../components/storefront/QuickViewModal';
import { StarRating } from '../../../components/storefront/StarRating';
import { STOREFRONT_COLORS } from '../../../components/storefront/tokens';
import { useTheme } from '../../../context/ThemeContext';
import { useFlyToCart } from '../../../context/FlyToCartContext';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { addToCart, setCheckoutOpen } from '../../cart/cartSlice';

const { TextArea } = Input;
const { useBreakpoint } = Grid;

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { isDark } = useTheme();
  const screens = useBreakpoint();
  const isMobile = screens.md === false;
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  const { triggerFlyToCart } = useFlyToCart();

  const productId = Number(id);
  const { data: product, isLoading, isError } = useGetProductByIdQuery(productId, { skip: !productId });
  useDocumentTitle(product ? product.name : 'Chi Tiết Sản Phẩm', product?.description);
  const { data: allProducts = [] } = useGetProductsQuery({ isActive: true });
  const { data: reviewsData, isLoading: isLoadingReviews } = useGetProductReviewsQuery(productId, { skip: !productId });
  const [submitReview, { isLoading: isSubmittingReview }] = useSubmitProductReviewMutation();

  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<ProductDto | null>(null);

  // Review form states
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewContent, setReviewContent] = useState('');

  const avgRating = reviewsData?.summary ? (reviewsData.summary.totalReviews > 0 ? reviewsData.summary.averageRating : 5.0) : 5.0;
  const totalReviewCount = reviewsData?.summary?.totalReviews ?? 0;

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
    if (!isAuthenticated) {
      message.info('Vui lòng đăng nhập tài khoản để tiến hành đặt hàng.');
      navigate('/login', { state: { from: location, reason: 'checkout' } });
      return;
    }
    dispatch(setCheckoutOpen(true));
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      message.warning('Vui lòng đăng nhập để gửi nhận xét sản phẩm.');
      return;
    }
    if (!reviewContent.trim()) {
      message.error('Vui lòng nhập nội dung nhận xét của bạn.');
      return;
    }

    try {
      await submitReview({
        productId,
        data: {
          rating: reviewRating,
          comment: reviewContent.trim(),
        },
      }).unwrap();

      setReviewContent('');
      message.success('Cảm ơn bạn đã gửi đánh giá! Nhận xét của bạn đã được hiển thị công khai.');
    } catch (err: unknown) {
      const error = err as { data?: { message?: string } };
      message.error(error?.data?.message || 'Có lỗi xảy ra khi gửi đánh giá.');
    }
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
                  {avgRating.toFixed(1)}
                </span>
              </div>
              <span style={{ color: isDark ? '#64748b' : '#cccccc' }}>|</span>
              <span style={{ fontSize: 13, color: isDark ? '#94a3b8' : '#666666' }}>
                <strong>{totalReviewCount}</strong> đánh giá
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
                    Đánh Giá Của Khách Hàng ({totalReviewCount})
                  </span>
                ),
                children: (
                  <div style={{ paddingTop: 16 }}>
                    {/* Rating Overview Box */}
                    <div
                      style={{
                        padding: '24px 28px',
                        borderRadius: 12,
                        backgroundColor: isDark ? '#0f172a' : '#faf8f5',
                        border: isDark ? '1px solid #334155' : '1px solid #f0ede6',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 20,
                        marginBottom: 32,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
                        <div style={{ textAlign: 'center' }}>
                          <div
                            style={{
                              fontSize: 42,
                              fontWeight: 900,
                              color: STOREFRONT_COLORS.primary,
                              lineHeight: 1,
                            }}
                          >
                            {avgRating.toFixed(1)}
                          </div>
                          <Rate
                            disabled
                            allowHalf
                            value={avgRating}
                            style={{ fontSize: 16, color: '#f59e0b', marginTop: 6 }}
                          />
                          <div style={{ fontSize: 12, color: isDark ? '#94a3b8' : '#777777', marginTop: 4 }}>
                            {totalReviewCount} lượt nhận xét
                          </div>
                        </div>

                        {/* Breakdown Bars */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 200 }}>
                          {[5, 4, 3, 2, 1].map((star) => {
                            const count =
                              star === 5
                                ? reviewsData?.summary.star5 || 0
                                : star === 4
                                ? reviewsData?.summary.star4 || 0
                                : star === 3
                                ? reviewsData?.summary.star3 || 0
                                : star === 2
                                ? reviewsData?.summary.star2 || 0
                                : reviewsData?.summary.star1 || 0;
                            const percent = totalReviewCount > 0 ? (count / totalReviewCount) * 100 : 0;
                            return (
                              <div key={star} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                                <span style={{ width: 28, color: isDark ? '#cbd5e1' : '#666666' }}>{star} ★</span>
                                <div
                                  style={{
                                    flex: 1,
                                    height: 6,
                                    borderRadius: 3,
                                    backgroundColor: isDark ? '#334155' : '#e2e8f0',
                                    overflow: 'hidden',
                                  }}
                                >
                                  <div
                                    style={{
                                      width: `${percent}%`,
                                      height: '100%',
                                      backgroundColor: '#f59e0b',
                                    }}
                                  />
                                </div>
                                <span style={{ width: 24, textAlign: 'right', color: isDark ? '#94a3b8' : '#888888' }}>
                                  {count}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <div style={{ fontWeight: 700, color: STOREFRONT_COLORS.secondary, fontSize: 13, textTransform: 'uppercase' }}>
                          Cam Kết Đánh Giá Thật
                        </div>
                        <p style={{ margin: '4px 0 0', fontSize: 13, color: isDark ? '#cbd5e1' : '#666666', maxWidth: 260 }}>
                          100% đánh giá từ khách hàng thực tế mua và trải nghiệm nông sản hữu cơ Vegist.
                        </p>
                      </div>
                    </div>

                    {/* Review List */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginBottom: 36 }}>
                      {isLoadingReviews ? (
                        <div style={{ textAlign: 'center', padding: '24px 0', color: isDark ? '#94a3b8' : '#777777' }}>
                          Đang tải đánh giá sản phẩm...
                        </div>
                      ) : !reviewsData?.reviews || reviewsData.reviews.length === 0 ? (
                        <div
                          style={{
                            padding: '36px 20px',
                            textAlign: 'center',
                            backgroundColor: isDark ? '#0f172a' : '#faf8f5',
                            borderRadius: 12,
                            border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
                          }}
                        >
                          <p style={{ color: isDark ? '#94a3b8' : '#666666', margin: 0, fontSize: 14 }}>
                            Chưa có nhận xét nào cho sản phẩm này. Hãy là người đầu tiên chia sẻ cảm nhận!
                          </p>
                        </div>
                      ) : (
                        reviewsData.reviews.map((rev) => (
                          <div
                            key={rev.id}
                            style={{
                              padding: '18px 22px',
                              borderRadius: 12,
                              backgroundColor: isDark ? '#0f172a' : '#faf8f5',
                              border: isDark ? '1px solid #334155' : '1px solid #f0ede6',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <div
                                  style={{
                                    width: 38,
                                    height: 38,
                                    borderRadius: '50%',
                                    backgroundColor: STOREFRONT_COLORS.primary,
                                    color: '#ffffff',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: 800,
                                    fontSize: 13,
                                  }}
                                >
                                  {rev.customerName.slice(0, 2).toUpperCase()}
                                </div>
                                <div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <div style={{ fontWeight: 800, color: isDark ? '#ffffff' : '#222222', fontSize: 14 }}>
                                      {rev.customerName}
                                    </div>
                                    {rev.isVerifiedPurchase && (
                                      <Tag
                                        icon={<SafetyCertificateFilled />}
                                        color="blue"
                                        style={{ fontSize: 11, borderRadius: 10, padding: '1px 8px' }}
                                      >
                                        Đã mua hàng
                                      </Tag>
                                    )}
                                  </div>
                                  <div style={{ fontSize: 11, color: isDark ? '#94a3b8' : '#888888', marginTop: 2 }}>
                                    {new Date(rev.createdAt).toLocaleDateString('vi-VN')}
                                  </div>
                                </div>
                              </div>
                              <Rate disabled value={rev.rating} style={{ fontSize: 13, color: '#f59e0b' }} />
                            </div>
                            <p style={{ margin: 0, fontSize: 14, color: isDark ? '#cbd5e1' : '#444444', lineHeight: 1.6 }}>
                              {rev.comment}
                            </p>
                          </div>
                        ))
                      )}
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
                      {user ? (
                        <form onSubmit={handleSubmitReview} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                          <div style={{ fontSize: 13, color: isDark ? '#cbd5e1' : '#555555' }}>
                            Đang đánh giá với tài khoản: <strong>{user.fullName || user.email}</strong>
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6, color: isDark ? '#cbd5e1' : '#333333' }}>
                              Đánh giá số sao:
                            </label>
                            <Rate value={reviewRating} onChange={setReviewRating} style={{ color: '#f59e0b' }} />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6, color: isDark ? '#cbd5e1' : '#333333' }}>
                              Nội dung nhận xét:
                            </label>
                            <TextArea
                              rows={3}
                              placeholder="Chia sẻ trải nghiệm về độ tươi ngon, chất lượng đóng gói và dịch vụ giao hàng..."
                              value={reviewContent}
                              onChange={(e) => setReviewContent(e.target.value)}
                              style={{ borderRadius: 8 }}
                            />
                          </div>
                          <div>
                            <Button
                              type="primary"
                              htmlType="submit"
                              loading={isSubmittingReview}
                              style={{
                                backgroundColor: STOREFRONT_COLORS.primary,
                                borderColor: STOREFRONT_COLORS.primary,
                                borderRadius: 20,
                                height: 40,
                                padding: '0 28px',
                                fontWeight: 700,
                              }}
                            >
                              Gửi đánh giá ngay
                            </Button>
                          </div>
                        </form>
                      ) : (
                        <div style={{ textAlign: 'center', padding: '16px 0' }}>
                          <p style={{ color: isDark ? '#94a3b8' : '#666666', fontSize: 14, marginBottom: 16 }}>
                            Bạn cần đăng nhập tài khoản khách hàng để gửi đánh giá và nhận điểm tích lũy.
                          </p>
                          <Link to="/login" state={{ from: location, reason: 'review' }}>
                            <Button
                              type="primary"
                              style={{
                                backgroundColor: STOREFRONT_COLORS.primary,
                                borderColor: STOREFRONT_COLORS.primary,
                                borderRadius: 20,
                                fontWeight: 700,
                              }}
                            >
                              Đăng nhập để đánh giá
                            </Button>
                          </Link>
                        </div>
                      )}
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
