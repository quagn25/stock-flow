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
  Modal,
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
import { STOREFRONT_COLORS, STOREFRONT_FONTS } from '../../../components/storefront/tokens';
import { useTheme } from '../../../context/ThemeContext';
import { useFlyToCart } from '../../../context/FlyToCartContext';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { addToCart, setCheckoutOpen } from '../../cart/cartSlice';
import { toggleWishlist, selectWishlistItems } from '../../wishlist/wishlistSlice';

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

  const [quantity, setQuantity] = useState(1);
  const [quickViewProduct, setQuickViewProduct] = useState<ProductDto | null>(null);
  const wishlistItems = useAppSelector(selectWishlistItems);
  const isWishlisted = wishlistItems.some((item) => item.id === productId);

  // Review form states
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewContent, setReviewContent] = useState('');

  const totalReviewCount = reviewsData?.summary?.totalReviews ?? 0;
  const avgRating = totalReviewCount > 0 ? reviewsData?.summary?.averageRating ?? 0 : 0;

  const formatMoney = (val: number) => {
    return new Intl.NumberFormat('vi-VN').format(val) + ' ₫';
  };

  const promptLoginForCart = () => {
    Modal.confirm({
      title: 'Yêu cầu đăng nhập',
      content: 'Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng',
      okText: 'Đăng nhập',
      cancelText: 'Hủy',
      centered: true,
      onOk: () => navigate('/login', { state: { from: location } }),
    });
  };

  const handleAddToCart = (e?: React.MouseEvent) => {
    if (!product) return;
    const stock =
      product.availableQuantity !== undefined
        ? product.availableQuantity
        : product.isInStock === false
        ? 0
        : undefined;
    if (stock !== undefined && stock <= 0) {
      message.error('Sản phẩm tạm hết hàng');
      return;
    }
    if (stock !== undefined && quantity > stock) {
      message.error(`Chỉ còn ${stock} sản phẩm trong kho`);
      setQuantity(stock);
      return;
    }
    if (!isAuthenticated) {
      e?.stopPropagation();
      promptLoginForCart();
      return;
    }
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
    message.success(`Đã thêm ${quantity} ${product.unit || 'Cái'} ${product.name} vào giỏ hàng`);
  };

  const handleAddToCartRelated = (p: ProductDto, qty = 1, e?: React.MouseEvent) => {
    const pStock =
      p.availableQuantity !== undefined
        ? p.availableQuantity
        : p.isInStock === false
        ? 0
        : undefined;
    if (pStock !== undefined && pStock <= 0) {
      message.error(`Sản phẩm "${p.name}" tạm hết hàng`);
      return;
    }
    if (pStock !== undefined && qty > pStock) {
      message.error(`Chỉ còn ${pStock} sản phẩm trong kho`);
      return;
    }
    if (!isAuthenticated) {
      e?.stopPropagation();
      promptLoginForCart();
      return;
    }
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
    message.success(`Đã thêm ${qty} ${p.unit || 'Cái'} ${p.name} vào giỏ hàng`);
  };

  const handleBuyNow = () => {
    if (!product) return;
    const stock =
      product.availableQuantity !== undefined
        ? product.availableQuantity
        : product.isInStock === false
        ? 0
        : undefined;
    if (stock !== undefined && stock <= 0) {
      message.error('Sản phẩm tạm hết hàng');
      return;
    }
    if (stock !== undefined && quantity > stock) {
      message.error(`Chỉ còn ${stock} sản phẩm trong kho`);
      setQuantity(stock);
      return;
    }
    if (!isAuthenticated) {
      promptLoginForCart();
      return;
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

  const currentImage = product.imageUrl || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=700&q=80';
  const availableStock =
    product.availableQuantity !== undefined
      ? product.availableQuantity
      : product.isInStock === false
      ? 0
      : undefined;
  const isOutOfStock = availableStock !== undefined && availableStock <= 0;

  // Related products from same category
  const relatedProducts = allProducts
    .filter((p) => p.categoryId === product.categoryId && p.id !== product.id)
    .slice(0, 4);

  return (
    <div style={{ minHeight: '100vh', backgroundColor: isDark ? STOREFRONT_COLORS.darkBg : STOREFRONT_COLORS.bgLight, paddingBottom: 60 }}>
      {/* ==========================================================
          1. BREADCRUMBS
         ========================================================== */}
      <div
        style={{
          backgroundColor: isDark ? '#090d16' : '#ffffff',
          borderBottom: `1px solid ${isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight}`,
          padding: '16px 24px',
        }}
      >
        <div style={{ maxWidth: 1320, margin: '0 auto' }}>
          <Breadcrumb
            separator=">"
            items={[
              { title: <Link to="/" style={{ color: STOREFRONT_COLORS.primary, fontWeight: 600 }}>Trang chủ</Link> },
              { title: <Link to="/shop" style={{ color: STOREFRONT_COLORS.primary, fontWeight: 600 }}>Cửa hàng</Link> },
              { title: <Link to={`/shop?category=${product.categoryId}`} style={{ color: isDark ? '#cbd5e1' : '#555555' }}>{product.categoryName || 'Sản phẩm'}</Link> },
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

            {/* Trust Features Bar */}
            <div
              style={{
                marginTop: 24,
                padding: '16px 20px',
                borderRadius: 10,
                backgroundColor: isDark ? '#0f172a' : STOREFRONT_COLORS.bgLight,
                border: `1px solid ${isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight}`,
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)',
                gap: 14,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <CarOutlined style={{ fontSize: 17, color: STOREFRONT_COLORS.primary }} />
                <span style={{ fontSize: 12.5, fontWeight: 600, color: isDark ? '#cbd5e1' : '#334155' }}>
                  Đặt hàng trực tuyến tiện lợi
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <SafetyCertificateOutlined style={{ fontSize: 17, color: STOREFRONT_COLORS.secondary }} />
                <span style={{ fontSize: 12.5, fontWeight: 600, color: isDark ? '#cbd5e1' : '#334155' }}>
                  Kiểm soát hạn dùng theo lô FEFO
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <SyncOutlined style={{ fontSize: 17, color: STOREFRONT_COLORS.primary }} />
                <span style={{ fontSize: 12.5, fontWeight: 600, color: isDark ? '#cbd5e1' : '#334155' }}>
                  Dễ dàng mua lại từ lịch sử đơn
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <CheckCircleOutlined style={{ fontSize: 17, color: STOREFRONT_COLORS.primary }} />
                <span style={{ fontSize: 12.5, fontWeight: 600, color: isDark ? '#cbd5e1' : '#334155' }}>
                  Giá niêm yết minh bạch
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Purchasing & Specifications */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: STOREFRONT_COLORS.secondary, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>
              {product.categoryName || 'Hàng thiết yếu'}
            </div>

            <h1
              style={{
                fontFamily: STOREFRONT_FONTS.sans,
                fontSize: isMobile ? 24 : 30,
                fontWeight: 800,
                color: isDark ? '#ffffff' : STOREFRONT_COLORS.textDark,
                margin: '0 0 12px 0',
                lineHeight: 1.25,
                letterSpacing: '-0.02em',
              }}
            >
              {product.name}
            </h1>

            {/* Rating */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
              {totalReviewCount > 0 ? (
                <>
                  <StarRating count={Math.round(avgRating)} size={14} />
                  <span style={{ fontSize: 13.5, fontWeight: 700, color: isDark ? '#f8fafc' : STOREFRONT_COLORS.textDark }}>
                    {avgRating.toFixed(1)}
                  </span>
                  <span style={{ color: isDark ? '#64748b' : '#cbd5e1' }}>·</span>
                  <span style={{ fontSize: 13, color: isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted }}>
                    <strong>{totalReviewCount}</strong> đánh giá
                  </span>
                </>
              ) : (
                <span style={{ fontSize: 13, color: isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted }}>
                  Chưa có đánh giá nào
                </span>
              )}
            </div>

            {/* Price Box */}
            <div
              style={{
                backgroundColor: isDark ? '#0f172a' : STOREFRONT_COLORS.bgLight,
                padding: '16px 20px',
                borderRadius: 12,
                border: `1px solid ${isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight}`,
                display: 'flex',
                alignItems: 'baseline',
                gap: 16,
                marginBottom: 20,
              }}
            >
              <span style={{ fontSize: 28, fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: STOREFRONT_COLORS.primary }}>
                {formatMoney(product.sellingPrice)}
              </span>
              <span style={{ marginLeft: 'auto', fontSize: 13, color: isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted }}>
                Đơn vị: <strong>{product.unit || 'Cái'}</strong>
              </span>
            </div>

            {/* Product Meta List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5, color: isDark ? '#cbd5e1' : '#475569', marginBottom: 24 }}>
              <div>
                <span style={{ fontWeight: 600, color: isDark ? '#f8fafc' : STOREFRONT_COLORS.textDark, minWidth: 120, display: 'inline-block' }}>
                  Danh mục:
                </span>
                <span>{product.categoryName || 'Hàng thiết yếu'}</span>
              </div>
              <div>
                <span style={{ fontWeight: 600, color: isDark ? '#f8fafc' : STOREFRONT_COLORS.textDark, minWidth: 120, display: 'inline-block' }}>
                  Mã vạch / SKU:
                </span>
                <span>{product.barcode || product.sku}</span>
              </div>
              <div>
                <span style={{ fontWeight: 600, color: isDark ? '#f8fafc' : STOREFRONT_COLORS.textDark, minWidth: 120, display: 'inline-block' }}>
                  Tình trạng:
                </span>
                {availableStock !== undefined ? (
                  availableStock > 0 ? (
                    <Tag color="success" style={{ fontWeight: 600, borderRadius: 4 }}>
                      Còn hàng ({availableStock} {product.unit || ''})
                    </Tag>
                  ) : (
                    <Tag color="error" style={{ fontWeight: 600, borderRadius: 4 }}>
                      Tạm hết hàng
                    </Tag>
                  )
                ) : (
                  <Tag color={product.isActive ? 'success' : 'default'} style={{ fontWeight: 600, borderRadius: 4 }}>
                    {product.isActive ? 'Đang kinh doanh' : 'Ngừng kinh doanh'}
                  </Tag>
                )}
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
                    disabled={isOutOfStock}
                    style={{
                      width: 38,
                      height: 38,
                      border: 'none',
                      backgroundColor: 'transparent',
                      color: isDark ? '#ffffff' : '#222222',
                      fontSize: 16,
                      fontWeight: 700,
                      cursor: isOutOfStock ? 'not-allowed' : 'pointer',
                      opacity: isOutOfStock ? 0.5 : 1,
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
                    onClick={() => {
                      if (isOutOfStock) {
                        message.error('Sản phẩm tạm hết hàng');
                        return;
                      }
                      if (availableStock !== undefined && quantity >= availableStock) {
                        message.error(`Chỉ còn ${availableStock} sản phẩm trong kho`);
                        return;
                      }
                      setQuantity(quantity + 1);
                    }}
                    style={{
                      width: 38,
                      height: 38,
                      border: 'none',
                      backgroundColor: 'transparent',
                      color: isDark ? '#ffffff' : '#222222',
                      fontSize: 16,
                      fontWeight: 700,
                      cursor: isOutOfStock ? 'not-allowed' : 'pointer',
                      opacity: isOutOfStock ? 0.5 : 1,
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
                    boxShadow: '0 4px 14px rgba(13, 148, 104, 0.22)',
                    opacity: isOutOfStock ? 0.6 : 1,
                    flex: 1,
                  }}
                >
                  {isOutOfStock ? 'Tạm hết hàng' : 'Thêm vào giỏ hàng'}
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
                    opacity: isOutOfStock ? 0.6 : 1,
                    flex: 1,
                  }}
                >
                  Mua ngay
                </Button>

                <Button
                  size="large"
                  icon={isWishlisted ? <HeartFilled style={{ color: '#ef4444' }} /> : <HeartOutlined />}
                  onClick={() => {
                    dispatch(toggleWishlist(product));
                    if (isWishlisted) {
                      message.info('Đã bỏ khỏi danh sách yêu thích');
                    } else {
                      message.success('Đã thêm vào danh sách yêu thích');
                    }
                  }}
                  aria-label={isWishlisted ? 'Bỏ yêu thích' : 'Thêm vào yêu thích'}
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
                label: <span style={{ fontSize: 15, fontWeight: 700 }}>Mô Tả Sản Phẩm</span>,
                children: (
                  <div style={{ lineHeight: 1.8, fontSize: 14.5, color: isDark ? '#cbd5e1' : '#475569', paddingTop: 12 }}>
                    <p style={{ margin: 0 }}>
                      {product.description?.trim()
                        ? product.description
                        : 'Chưa có mô tả chi tiết cho sản phẩm này.'}
                    </p>
                  </div>
                ),
              },
              {
                key: 'guide',
                label: <span style={{ fontSize: 15, fontWeight: 700 }}>Lưu Ý Bảo Quản</span>,
                children: (
                  <div style={{ lineHeight: 1.8, fontSize: 14.5, color: isDark ? '#cbd5e1' : '#475569', paddingTop: 12 }}>
                    <p style={{ margin: 0 }}>
                      Vui lòng đọc kỹ hướng dẫn bảo quản và hạn sử dụng in trên bao bì sản phẩm. Với thực phẩm tươi sống hoặc cần giữ lạnh, nên bảo quản ngay trong ngăn mát sau khi nhận hàng.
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
                            {totalReviewCount > 0 ? avgRating.toFixed(1) : '—'}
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
                        <p style={{ margin: '4px 0 0', fontSize: 13, color: isDark ? '#cbd5e1' : '#475569', maxWidth: 260 }}>
                          100% đánh giá từ khách hàng thực tế mua và sử dụng sản phẩm tại StockFlow.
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
                                  {(rev.customerName || 'KH').slice(0, 2).toUpperCase()}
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
                    fontFamily: STOREFRONT_FONTS.sans,
                    fontSize: 22,
                    fontWeight: 800,
                    margin: '4px 0 0',
                    color: isDark ? '#ffffff' : STOREFRONT_COLORS.textDark,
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
