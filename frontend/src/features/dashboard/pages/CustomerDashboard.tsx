import React, { useState, useEffect, useMemo } from 'react';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { message, Button, Tag, Modal } from 'antd';
import {
  LeftOutlined,
  RightOutlined,
  ShoppingCartOutlined,
} from '@ant-design/icons';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useGetProductsQuery } from '../../products/productApi';
import { useGetCategoriesQuery } from '../../categories/categoryApi';
import { addToCart } from '../../cart/cartSlice';
import { toggleWishlist as toggleWishlistAction, selectWishlistItems } from '../../wishlist/wishlistSlice';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { useTheme } from '../../../context/ThemeContext';
import { useFlyToCart } from '../../../context/FlyToCartContext';
import type { ProductDto } from '../../products/types';
import { BLOG_POSTS } from '../../content/data/blogsData';
import {
  STOREFRONT_COLORS,
  SectionHeader,
  ProductCard,
  CategoryCard,
  BlogCard,
  QuickViewModal,
} from '../../../components/storefront';

const HERO_SLIDES = [
  {
    id: 1,
    prefix: 'Siêu thị mini StockFlow',
    serifSuffix: 'Thực phẩm tươi mỗi ngày',
    price: 'Giá niêm yết minh bạch · Mua sắm tiện lợi',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=1000&q=80',
    stickerTop: 'TƯƠI MỚI',
    stickerYear: 'STOCKFLOW 2026',
    bgColor: STOREFRONT_COLORS.primaryDark,
  },
  {
    id: 2,
    prefix: 'Rau củ & Trái cây sạch',
    serifSuffix: 'Chọn lọc mỗi sáng',
    price: 'Hạn sử dụng rõ ràng theo từng lô FEFO',
    image: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=1000&q=80',
    stickerTop: 'RAU CỦ TƯƠI',
    stickerYear: 'FEFO 2026',
    bgColor: STOREFRONT_COLORS.primaryDark,
  },
  {
    id: 3,
    prefix: 'Hàng tiêu dùng thiết yếu',
    serifSuffix: 'Sữa, đồ uống & gia vị',
    price: 'Nhập mã CHAO2026 giảm 10% đơn từ 150.000 ₫',
    image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=1000&q=80',
    stickerTop: 'ƯU ĐÃI 10%',
    stickerYear: 'CHAO2026',
    bgColor: STOREFRONT_COLORS.primaryDeep,
  },
];

const CATEGORY_VISUALS = [
  { bg: '#f0fdf4', color: '#15803d', path: 'M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10ZM2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12' },
  { bg: '#eff6ff', color: '#1d4ed8', path: 'M8 2h8l1 4v14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V6l1-4Z M7 10h10' },
  { bg: '#fefce8', color: '#ca8a04', path: 'M17 8h1a4 4 0 1 1 0 8h-1 M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z' },
  { bg: '#fff7ed', color: '#c2410c', path: 'M12 2L2 7l10 5 10-5-10-5Z M2 17l10 5 10-5 M2 12l10 5 10-5' },
  { bg: '#fdf2f8', color: '#be185d', path: 'M10 2v4 M14 2v4 M6 8h12l-1 12a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L6 8Z' },
  { bg: '#f5f3ff', color: '#6d28d9', path: 'M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z M3 6h18 M16 10a4 4 0 0 1-8 0' },
];

const renderCategoryIcon = (index: number) => {
  const visual = CATEGORY_VISUALS[index % CATEGORY_VISUALS.length];
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke={visual.color}
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={visual.path} />
    </svg>
  );
};

export const CustomerDashboard: React.FC = () => {
  useDocumentTitle('Trang Chủ - Siêu Thị Mini StockFlow');
  const { isDark } = useTheme();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const [searchParams, setSearchParams] = useSearchParams();
  const { triggerFlyToCart } = useFlyToCart();

  const [currentSlide, setCurrentSlide] = useState<number>(0);
  const [isSlidePaused, setIsSlidePaused] = useState<boolean>(false);
  const [quickViewProduct, setQuickViewProduct] = useState<ProductDto | null>(null);

  const wishlistItems = useAppSelector(selectWishlistItems);
  const wishlistIds = useMemo(() => new Set(wishlistItems.map((item) => item.id)), [wishlistItems]);

  const { data: dbProducts = [] } = useGetProductsQuery({ isActive: true });
  const { data: dbCategories = [] } = useGetCategoriesQuery();

  useEffect(() => {
    if (isSlidePaused) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [isSlidePaused]);

  const handleToggleWishlist = (id: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const product = dbProducts.find((p) => p.id === id);
    if (!product) return;
    const already = wishlistIds.has(id);
    dispatch(toggleWishlistAction(product));
    if (already) {
      message.info('Đã xóa khỏi danh sách yêu thích');
    } else {
      message.success('Đã thêm vào danh sách yêu thích');
    }
  };

  const handleAddToCart = (p: ProductDto, qty = 1, e?: React.MouseEvent) => {
    if (!isAuthenticated) {
      e?.stopPropagation();
      Modal.confirm({
        title: 'Yêu cầu đăng nhập',
        content: 'Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng',
        okText: 'Đăng nhập',
        cancelText: 'Hủy',
        centered: true,
        onOk: () => navigate('/login', { state: { from: location } }),
      });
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
          categoryName: p.categoryName || 'Hàng thiết yếu',
          imageUrl: p.imageUrl,
        },
        quantity: qty,
      })
    );
    message.success(`Đã thêm "${p.name}" vào giỏ hàng!`);
  };

  const selectedCategoryParam = searchParams.get('category') || '';
  const searchQuery = (searchParams.get('q') || searchParams.get('search') || '').toLowerCase();

  const selectedCategoryLabel = useMemo(() => {
    if (!selectedCategoryParam) return '';
    const asId = Number(selectedCategoryParam);
    if (!Number.isNaN(asId) && asId > 0) {
      return dbCategories.find((c) => c.id === asId)?.name || selectedCategoryParam;
    }
    return selectedCategoryParam;
  }, [selectedCategoryParam, dbCategories]);

  const filteredProducts = useMemo(() => {
    if (!selectedCategoryParam && !searchQuery) return dbProducts;
    const catId = Number(selectedCategoryParam);
    const isNumericCat = !Number.isNaN(catId) && catId > 0;
    return dbProducts.filter((p) => {
      const matchesCat =
        !selectedCategoryParam ||
        (isNumericCat
          ? p.categoryId === catId
          : Boolean(p.categoryName && p.categoryName.toLowerCase().includes(selectedCategoryParam.toLowerCase())));
      const matchesSearch = !searchQuery || p.name.toLowerCase().includes(searchQuery);
      return matchesCat && matchesSearch;
    });
  }, [dbProducts, selectedCategoryParam, searchQuery]);

  const hasActiveFilter = Boolean(selectedCategoryParam || searchQuery);
  const isZeroResult = hasActiveFilter && filteredProducts.length === 0;

  const displayProducts = hasActiveFilter ? filteredProducts : dbProducts;
  const suggestedProducts = useMemo(() => displayProducts.slice(0, 10), [displayProducts]);

  const visibleCategories = useMemo(() => {
    return dbCategories.slice(0, 6).map((cat) => {
      const count = dbProducts.filter((p) => p.categoryId === cat.id).length;
      return {
        id: cat.id,
        name: cat.name,
        countText: `${count} sản phẩm`,
      };
    });
  }, [dbCategories, dbProducts]);

  return (
    <div
      className="sf-page-enter"
      style={{ backgroundColor: isDark ? STOREFRONT_COLORS.darkBg : STOREFRONT_COLORS.bgLight, minHeight: '100vh', paddingBottom: 48 }}
    >
      {/* WINMART-STYLE BENTO HERO (Main Carousel + 2 Right-Hand Sub Banners) */}
      <section style={{ maxWidth: 1320, margin: '0 auto', padding: '16px 20px 0' }}>
        <div className="sf-hero-grid">
          {/* Left: Main Carousel Banner */}
          <div
            onMouseEnter={() => setIsSlidePaused(true)}
            onMouseLeave={() => setIsSlidePaused(false)}
            style={{
              position: 'relative',
              borderRadius: 16,
              overflow: 'hidden',
              minHeight: 340,
              backgroundColor: HERO_SLIDES[currentSlide].bgColor,
              display: 'flex',
              alignItems: 'center',
              transition: 'background-color 0.4s ease',
            }}
          >
            <img
              src={HERO_SLIDES[currentSlide].image}
              alt={HERO_SLIDES[currentSlide].prefix}
              loading="eager"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(95deg, rgba(20, 83, 45, 0.88) 0%, rgba(21, 128, 61, 0.62) 40%, rgba(21, 128, 61, 0.08) 68%, transparent 100%)',
              }}
            />

            <div style={{ position: 'relative', zIndex: 2, padding: '32px 36px', maxWidth: 500, color: '#ffffff' }}>
              <span
                style={{
                  display: 'inline-block',
                  padding: '4px 10px',
                  borderRadius: 999,
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  border: '1px solid rgba(255,255,255,0.35)',
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  marginBottom: 12,
                }}
              >
                {HERO_SLIDES[currentSlide].stickerTop} · {HERO_SLIDES[currentSlide].stickerYear}
              </span>

              <h1
                style={{
                  color: '#ffffff',
                  fontSize: 'clamp(26px, 3.2vw, 38px)',
                  fontWeight: 800,
                  lineHeight: 1.16,
                  margin: '0 0 10px 0',
                  letterSpacing: '-0.02em',
                }}
              >
                {HERO_SLIDES[currentSlide].prefix}
                <br />
                <span style={{ color: '#bbf7d0', fontWeight: 600 }}>
                  {HERO_SLIDES[currentSlide].serifSuffix}
                </span>
              </h1>

              <p style={{ fontSize: 14.5, color: 'rgba(255, 255, 255, 0.92)', margin: '0 0 22px 0', lineHeight: 1.5 }}>
                {HERO_SLIDES[currentSlide].price}
              </p>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="sf-btn-press"
                  onClick={() => navigate('/shop')}
                  style={{
                    backgroundColor: '#ffffff',
                    color: STOREFRONT_COLORS.primaryDark,
                    border: 'none',
                    borderRadius: 10,
                    padding: '10px 20px',
                    fontSize: 13.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.14)',
                  }}
                >
                  <ShoppingCartOutlined style={{ fontSize: 15 }} />
                  Mua sắm ngay
                </button>
                <button
                  type="button"
                  className="sf-btn-press"
                  onClick={() => {
                    const el = document.getElementById('trending-products');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.16)',
                    color: '#ffffff',
                    border: '1px solid rgba(255,255,255,0.45)',
                    borderRadius: 10,
                    padding: '10px 18px',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Xem kệ hàng
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCurrentSlide((prev) => (prev === 0 ? HERO_SLIDES.length - 1 : prev - 1))}
              style={carouselNavBtnStyle('left')}
              aria-label="Slide trước"
            >
              <LeftOutlined />
            </button>
            <button
              type="button"
              onClick={() => setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length)}
              style={carouselNavBtnStyle('right')}
              aria-label="Slide tiếp theo"
            >
              <RightOutlined />
            </button>

            {/* Slide Indicator Dots */}
            <div style={{ position: 'absolute', bottom: 14, left: 36, display: 'flex', gap: 6, zIndex: 3 }}>
              {HERO_SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Chuyển đến slide ${idx + 1}`}
                  onClick={() => setCurrentSlide(idx)}
                  style={{
                    width: idx === currentSlide ? 24 : 8,
                    height: 8,
                    borderRadius: 999,
                    border: 'none',
                    padding: 0,
                    backgroundColor: idx === currentSlide ? '#ffffff' : 'rgba(255,255,255,0.45)',
                    cursor: 'pointer',
                    transition: 'width 220ms cubic-bezier(0.16, 1, 0.3, 1), background-color 180ms ease',
                  }}
                />
              ))}
            </div>
          </div>

          {/* Right: 2 Stacked Promo Sub-Banners */}
          <div style={{ display: 'grid', gridTemplateRows: '1fr 1fr', gap: 14 }}>
            <div
              role="button"
              tabIndex={0}
              onClick={() => navigate('/shop')}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') navigate('/shop'); }}
              className="sf-card-interactive"
              style={{
                position: 'relative',
                borderRadius: 16,
                overflow: 'hidden',
                cursor: 'pointer',
                minHeight: 162,
                backgroundColor: STOREFRONT_COLORS.primaryDark,
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <img
                src="https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&q=80"
                alt="Rau củ & trái cây tươi mỗi ngày"
                loading="eager"
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(95deg, rgba(20, 83, 45, 0.86) 0%, rgba(21, 128, 61, 0.45) 55%, rgba(21, 128, 61, 0.08) 100%)',
                }}
              />
              <div style={{ position: 'relative', zIndex: 2, padding: '18px 22px', color: '#ffffff' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#bbf7d0', letterSpacing: '0.06em' }}>
                  CHỌN LỌC MỖI NGÀY
                </div>
                <div style={{ fontSize: 18, fontWeight: 800, lineHeight: 1.25, margin: '4px 0 8px' }}>
                  Rau củ & trái cây sạch
                </div>
                <span style={{ fontSize: 12.5, fontWeight: 700, textDecoration: 'underline' }}>
                  Xem ngay →
                </span>
              </div>
            </div>

            <div
              role="button"
              tabIndex={0}
              onClick={() => {
                navigator.clipboard?.writeText('CHAO2026');
                message.success('Đã sao chép mã ưu đãi CHAO2026!');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  navigator.clipboard?.writeText('CHAO2026');
                  message.success('Đã sao chép mã ưu đãi CHAO2026!');
                }
              }}
              className="sf-card-interactive"
              style={{
                position: 'relative',
                borderRadius: 16,
                overflow: 'hidden',
                cursor: 'pointer',
                minHeight: 162,
                backgroundColor: '#166534',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <img
                src="https://images.unsplash.com/photo-1604719312566-8912e9227c6a?w=600&q=80"
                alt="Ưu đãi CHAO2026 giảm 10%"
                loading="eager"
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(95deg, rgba(22, 101, 52, 0.88) 0%, rgba(21, 128, 61, 0.45) 55%, rgba(21, 128, 61, 0.08) 100%)',
                }}
              />
              <div style={{ position: 'relative', zIndex: 2, padding: '18px 22px', color: '#ffffff' }}>
                <div style={{ fontSize: 18, fontWeight: 800, lineHeight: 1.25, margin: '0 0 8px' }}>
                  CHAO2026 · Giảm 10%
                </div>
                <span style={{ fontSize: 12.5, fontWeight: 700, textDecoration: 'underline' }}>
                  Chạm để sao chép →
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* REAL CATEGORIES FROM DATABASE (WinMart Quick Grid) */}
      {visibleCategories.length > 0 && (
        <section id="categories" style={{ maxWidth: 1320, margin: '20px auto 0', padding: '0 20px' }}>
          <div className="sf-shelf">
            <SectionHeader title="Danh mục sản phẩm" />

            <div className="sf-category-grid">
              {visibleCategories.map((cat, idx) => (
                <CategoryCard
                  key={cat.id}
                  name={cat.name}
                  itemCountText={cat.countText}
                  tintBg={CATEGORY_VISUALS[idx % CATEGORY_VISUALS.length].bg}
                  icon={renderCategoryIcon(idx)}
                  onClick={() => navigate(`/shop?category=${cat.id}`)}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SUGGESTED PRODUCTS (Single balanced WinMart Shelf) */}
      <section id="trending-products" style={{ maxWidth: 1320, margin: '20px auto 0', padding: '0 20px' }}>
        <div id="all-products" />
        <div className="sf-shelf">
          <SectionHeader
            title="Sản phẩm gợi ý"
            subtitle={
              selectedCategoryLabel
                ? `Đang lọc theo danh mục: ${selectedCategoryLabel}`
                : 'Các mặt hàng tiêu dùng thiết yếu cho gia đình hôm nay'
            }
            actionText="Xem tất cả"
            onActionClick={() => navigate('/shop')}
          />

          {hasActiveFilter && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                flexWrap: 'wrap',
                marginBottom: 16,
                padding: '10px 14px',
                backgroundColor: isDark ? '#0f172a' : STOREFRONT_COLORS.cardBgIvory,
                borderRadius: 10,
                border: `1px solid ${isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderIvory}`,
              }}
            >
              <span style={{ fontSize: 13, color: isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted, fontWeight: 600 }}>
                Đang lọc:
              </span>
              {selectedCategoryParam && (
                <Tag
                  closable
                  onClose={() => {
                    const next = new URLSearchParams(searchParams);
                    next.delete('category');
                    setSearchParams(next);
                  }}
                  color="green"
                  style={{ borderRadius: 12, padding: '2px 10px', fontSize: 12, fontWeight: 600 }}
                >
                  Danh mục: {selectedCategoryLabel}
                </Tag>
              )}
              {searchQuery && (
                <Tag
                  closable
                  onClose={() => {
                    const next = new URLSearchParams(searchParams);
                    next.delete('q');
                    next.delete('search');
                    setSearchParams(next);
                  }}
                  color="cyan"
                  style={{ borderRadius: 12, padding: '2px 10px', fontSize: 12, fontWeight: 600 }}
                >
                  Từ khóa: "{searchQuery}"
                </Tag>
              )}
              <Button
                type="link"
                size="small"
                onClick={() => setSearchParams({})}
                style={{ color: isDark ? '#4ade80' : STOREFRONT_COLORS.primaryDark, fontWeight: 700, padding: 0 }}
              >
                Xóa tất cả bộ lọc
              </Button>
            </div>
          )}

          {isZeroResult ? (
            <div
              style={{
                backgroundColor: isDark ? '#0f172a' : '#f8fafc',
                borderRadius: 12,
                padding: '48px 24px',
                textAlign: 'center',
                border: `1px dashed ${isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight}`,
              }}
            >
              <h3 style={{ fontSize: 18, fontWeight: 700, color: isDark ? '#ffffff' : STOREFRONT_COLORS.textDark, marginBottom: 8 }}>
                Không tìm thấy sản phẩm phù hợp
              </h3>
              <p style={{ fontSize: 14, color: isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted, maxWidth: 460, margin: '0 auto 20px', lineHeight: 1.6 }}>
                Hiện không có mặt hàng nào khớp với bộ lọc bạn chọn. Hãy thử xóa bộ lọc hoặc xem toàn bộ cửa hàng.
              </p>
              <Button
                type="primary"
                size="large"
                onClick={() => navigate('/shop')}
                style={{
                  backgroundColor: STOREFRONT_COLORS.primaryDark,
                  borderColor: STOREFRONT_COLORS.primaryDark,
                  borderRadius: 10,
                  fontWeight: 700,
                }}
              >
                Xem toàn bộ sản phẩm
              </Button>
            </div>
          ) : (
            <div className="sf-product-grid">
              {suggestedProducts.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  variant="standard"
                  isWishlisted={wishlistIds.has(p.id)}
                  onToggleWishlist={handleToggleWishlist}
                  onAddToCart={(prod, e) => handleAddToCart(prod, 1, e)}
                  onQuickView={(prod) => setQuickViewProduct(prod)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* BLOG SECTION (Wrapped in matching .sf-shelf) */}
      <section style={{ maxWidth: 1320, margin: '20px auto 0', padding: '0 20px' }}>
        <div className="sf-shelf">
          <SectionHeader
            title="Cẩm nang mua sắm"
            subtitle="Mẹo bảo quản thực phẩm và lên kế hoạch đi chợ gọn gàng mỗi tuần"
            actionText="Xem thêm"
            onActionClick={() => navigate('/blogs')}
          />

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 16,
            }}
          >
            {BLOG_POSTS.map((post) => (
              <BlogCard
                key={post.id}
                title={post.title}
                date={post.date}
                author={post.author}
                excerpt={post.excerpt}
                image={post.image}
                onReadMore={() => navigate(`/blogs/${post.id}`)}
              />
            ))}
          </div>
        </div>
      </section>

      <QuickViewModal
        open={!!quickViewProduct}
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        isWishlisted={quickViewProduct ? wishlistIds.has(quickViewProduct.id) : false}
        onToggleWishlist={handleToggleWishlist}
        onAddToCart={(prod, qty, e) => handleAddToCart(prod, qty, e)}
      />
    </div>
  );
};

function carouselNavBtnStyle(direction: 'left' | 'right'): React.CSSProperties {
  return {
    position: 'absolute',
    [direction]: 16,
    top: '50%',
    transform: 'translateY(-50%)',
    width: 40,
    height: 40,
    borderRadius: '50%',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    border: '1px solid rgba(255, 255, 255, 0.4)',
    color: '#ffffff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    zIndex: 3,
  };
}

export default CustomerDashboard;
