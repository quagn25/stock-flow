import React, { useState, useEffect, useMemo } from 'react';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { message, Button, Tag } from 'antd';
import {
  LeftOutlined,
  RightOutlined,
  ShoppingCartOutlined,
  CheckCircleOutlined,
  DollarOutlined,
  CreditCardOutlined,
  CustomerServiceOutlined,
  ClockCircleOutlined,
  TagOutlined,
} from '@ant-design/icons';
import { useDispatch } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { useGetProductsQuery } from '../../products/productApi';
import { useGetCategoriesQuery } from '../../categories/categoryApi';
import type { AppDispatch } from '../../../store';
import { addToCart } from '../../cart/cartSlice';
import { useTheme } from '../../../context/ThemeContext';
import { useFlyToCart } from '../../../context/FlyToCartContext';
import type { ProductDto } from '../../products/types';
import {
  STOREFRONT_COLORS,
  STOREFRONT_FONTS,
  SectionHeader,
  ProductCard,
  CategoryCard,
  BlogCard,
  PromoBanner,
  QuickViewModal,
} from '../../../components/storefront';

// Hero slides for the auto-rotating hero carousel
const HERO_SLIDES = [
  {
    id: 1,
    prefix: 'Fresh & Healthy',
    serifSuffix: 'Organic Dry-fruit',
    price: 'Chỉ từ 45.000 ₫ ~ 180.000 ₫',
    image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=800&q=80',
    stickerTop: 'HÀNG TỰ NHIÊN',
    stickerYear: 'ORGANIC 2026',
    bgColor: STOREFRONT_COLORS.primary,
  },
  {
    id: 2,
    prefix: 'Pure & Delicious',
    serifSuffix: 'Farm Fresh Fruits',
    price: 'Giảm giá 15% tất cả đơn hàng đầu',
    image: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=800&q=80',
    stickerTop: 'NÔNG SẢN VIỆT',
    stickerYear: 'VIETGAP 2026',
    bgColor: STOREFRONT_COLORS.secondary,
  },
  {
    id: 3,
    prefix: 'Special Selection',
    serifSuffix: 'Natural Spices & Seeds',
    price: 'Giao nhanh hỏa tốc 2 giờ',
    image: 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?w=800&q=80',
    stickerTop: 'HẠT DINH DƯỠNG',
    stickerYear: 'CAO CẤP 2026',
    bgColor: STOREFRONT_COLORS.primaryDark,
  },
];

// Clean custom SVG line icons for category cards
const CategoryLineIcons: Record<string, React.ReactNode> = {
  fruits: (
    <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke={STOREFRONT_COLORS.secondary} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2a5 5 0 0 0-5 5v1a5 5 0 0 0 10 0V7a5 5 0 0 0-5-5z" />
      <path d="M12 12c-4 0-7 3-7 7a3 3 0 0 0 6 0" />
      <path d="M13 19a3 3 0 0 0 6 0c0-4-3-7-7-7" />
    </svg>
  ),
  vegetables: (
    <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke={STOREFRONT_COLORS.secondary} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 16.5c1.5 1.5 4 1.5 5.5 0l9-9c1.5-1.5 1.5-4 0-5.5s-4-1.5-5.5 0l-9 9c-1.5 1.5-1.5 4 0 5.5z" />
      <path d="m14 4 6 6" />
      <path d="m5 17-3 5 5-3" />
    </svg>
  ),
  nuts: (
    <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke={STOREFRONT_COLORS.secondary} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="8" />
      <path d="M12 4c2 3 3 5 3 8s-1 5-3 8" />
      <path d="M12 4c-2 3-3 5-3 8s1 5 3 8" />
    </svg>
  ),
  dairy: (
    <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke={STOREFRONT_COLORS.secondary} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 2h8v4H8z" />
      <path d="M6 6h12l-1 14H7L6 6z" />
      <path d="M10 11h4" />
    </svg>
  ),
  honey: (
    <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke={STOREFRONT_COLORS.secondary} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2v4" />
      <path d="m4.93 10.93 2.83-2.83" />
      <path d="M2 18h20" />
      <path d="M6 18a6 6 0 0 1 12 0" />
    </svg>
  ),
  eggs: (
    <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke={STOREFRONT_COLORS.secondary} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="12" cy="13" rx="7" ry="9" />
    </svg>
  ),
};

const DefaultLineIcon = (
  <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke={STOREFRONT_COLORS.secondary} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 3" />
  </svg>
);

const DISPLAY_CATEGORIES = [
  { key: 'fruits', name: 'Fresh Fruit', dbName: 'Trái cây', count: '38+ Items' },
  { key: 'vegetables', name: 'Fresh Vegetable', dbName: 'Rau củ', count: '45+ Items' },
  { key: 'nuts', name: 'Dried Nuts', dbName: 'Hạt dinh dưỡng', count: '24+ Items' },
  { key: 'dairy', name: 'Fresh Milk', dbName: 'Bơ sữa & Trứng', count: '18+ Items' },
  { key: 'honey', name: 'Honey & Jam', dbName: 'Gia vị & Đồ khô', count: '29+ Items' },
  { key: 'eggs', name: 'Organic Egg', dbName: 'Nông sản sạch', count: '15+ Items' },
];

const BRANDS = ['kellogg', 'softlim', 'nestlo', 'hallion', 'orqeniy'];

const BLOG_POSTS = [
  {
    id: 1,
    title: 'Cách bảo quản rau củ tươi ngon suốt cả tuần',
    date: '20 OCT 2026',
    author: 'BY ADMIN',
    excerpt: 'Phương pháp giữ trọn vi chất dinh dưỡng của nông sản sạch ngay trong tủ lạnh gia đình.',
    image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&q=80',
  },
  {
    id: 2,
    title: 'Xu hướng sử dụng hạt dinh dưỡng hữu cơ',
    date: '18 OCT 2026',
    author: 'BY NUTRITIONIST',
    excerpt: 'Khám phá năng lượng lành mạnh từ hạt hạnh nhân, óc chó và hạt điều sấy tự nhiên.',
    image: 'https://images.unsplash.com/photo-1509358271058-acd22cc93898?w=600&q=80',
  },
  {
    id: 3,
    title: 'Hành trình từ nông trại hữu cơ đến bàn ăn',
    date: '15 OCT 2026',
    author: 'BY VEGIST TEAM',
    excerpt: 'Tiêu chuẩn VietGAP và quy trình kiểm duyệt chất lượng gắt gao tại các vườn liên kết.',
    image: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=600&q=80',
  },
  {
    id: 4,
    title: '5 công thức nước ép thanh lọc cơ thể mỗi sáng',
    date: '12 OCT 2026',
    author: 'BY CHEF LINH',
    excerpt: 'Bổ sung vitamin và tăng cường sức đề kháng với rau má, cần tây và cam sành mọng nước.',
    image: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=600&q=80',
  },
];

export const CustomerDashboard: React.FC = () => {
  useDocumentTitle('Trang Chủ - Nông Sản Hữu Cơ Tươi Sạch');
  const { isDark } = useTheme();
  const dispatch = useDispatch<AppDispatch>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { triggerFlyToCart } = useFlyToCart();

  // State
  const [currentSlide, setCurrentSlide] = useState<number>(0);
  const [isSlidePaused, setIsSlidePaused] = useState<boolean>(false);
  const [wishlist, setWishlist] = useState<number[]>([]);
  const [quickViewProduct, setQuickViewProduct] = useState<ProductDto | null>(null);

  // Queries
  const { data: dbProducts = [] } = useGetProductsQuery({ isActive: true });
  const { data: dbCategories = [] } = useGetCategoriesQuery();

  // Auto-slide carousel effect (every 5 seconds)
  useEffect(() => {
    if (isSlidePaused) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [isSlidePaused]);

  // Wishlist toggle
  const toggleWishlist = (id: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (wishlist.includes(id)) {
      setWishlist((prev) => prev.filter((item) => item !== id));
      message.info('Đã xóa khỏi danh sách yêu thích');
    } else {
      setWishlist((prev) => [...prev, id]);
      message.success('Đã thêm vào danh sách yêu thích ♥');
    }
  };

  // Add to cart with FLY-TO-CART animation
  const handleAddToCart = (p: ProductDto, qty = 1, e?: React.MouseEvent) => {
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
          categoryName: p.categoryName || 'Nông sản sạch',
          imageUrl: p.imageUrl,
        },
        quantity: qty,
      })
    );
    message.success(`Đã thêm "${p.name}" vào giỏ hàng!`);
  };

  // URL query parameter filters
  const selectedCategory = searchParams.get('category') || '';
  const searchQuery = (searchParams.get('q') || searchParams.get('search') || '').toLowerCase();

  const filteredProducts = useMemo(() => {
    if (!selectedCategory && !searchQuery) return dbProducts;
    return dbProducts.filter((p) => {
      const matchesCat = !selectedCategory || (p.categoryName && p.categoryName.toLowerCase().includes(selectedCategory.toLowerCase()));
      const matchesSearch = !searchQuery || p.name.toLowerCase().includes(searchQuery);
      return matchesCat && matchesSearch;
    });
  }, [dbProducts, selectedCategory, searchQuery]);

  const hasActiveFilter = Boolean(selectedCategory || searchQuery);
  const isZeroResult = hasActiveFilter && filteredProducts.length === 0;

  // Slices for sections
  const displayProducts = hasActiveFilter ? filteredProducts : dbProducts;
  const trendingProducts = useMemo(() => displayProducts.slice(0, 5), [displayProducts]);
  const dealProducts = useMemo(() => (hasActiveFilter ? displayProducts.slice(5, 9) : dbProducts.slice(5, 9)), [hasActiveFilter, displayProducts, dbProducts]);

  return (
    <div style={{ backgroundColor: isDark ? STOREFRONT_COLORS.darkBg : STOREFRONT_COLORS.bgLight, minHeight: '100vh', paddingBottom: 60 }}>
      {/* ==========================================================
          SHOT 1: FULL-WIDTH TERRACOTTA HERO SLIDER
         ========================================================== */}
      <section
        onMouseEnter={() => setIsSlidePaused(true)}
        onMouseLeave={() => setIsSlidePaused(false)}
        style={{
          position: 'relative',
          backgroundColor: HERO_SLIDES[currentSlide].bgColor,
          color: '#ffffff',
          overflow: 'hidden',
          padding: '60px 40px 70px',
          minHeight: 520,
          display: 'flex',
          alignItems: 'center',
          transition: 'background-color 0.4s ease',
        }}
      >
        <div
          style={{
            maxWidth: 1320,
            margin: '0 auto',
            width: '100%',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            alignItems: 'center',
            gap: 40,
            position: 'relative',
            zIndex: 2,
          }}
        >
          {/* Left Text */}
          <div style={{ maxWidth: 540 }}>
            <h1
              style={{
                color: '#ffffff',
                fontSize: 'clamp(38px, 5.5vw, 64px)',
                fontWeight: 900,
                lineHeight: 1.05,
                margin: '0 0 16px 0',
                letterSpacing: '-0.03em',
              }}
            >
              {HERO_SLIDES[currentSlide].prefix}
              <br />
              <span
                style={{
                  fontFamily: STOREFRONT_FONTS.serif,
                  fontWeight: 400,
                  fontStyle: 'italic',
                }}
              >
                {HERO_SLIDES[currentSlide].serifSuffix}
              </span>
            </h1>

            <p style={{ fontSize: 18, color: 'rgba(255, 255, 255, 0.95)', margin: '0 0 28px 0', fontWeight: 500 }}>
              {HERO_SLIDES[currentSlide].price}
            </p>

            <button
              onClick={() => {
                const el = document.getElementById('trending-products');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              style={{
                backgroundColor: '#222222',
                color: '#ffffff',
                border: 'none',
                borderRadius: 30,
                padding: '12px 28px',
                fontSize: 13,
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
              }}
            >
              MUA NGAY <ShoppingCartOutlined style={{ fontSize: 15 }} />
            </button>
          </div>

          {/* Right Plate Image with Yellow Circular Sticker */}
          <div style={{ position: 'relative', display: 'flex', justifyContent: 'center' }}>
            <div
              style={{
                width: 'clamp(280px, 34vw, 440px)',
                height: 'clamp(280px, 34vw, 440px)',
                borderRadius: '50%',
                overflow: 'hidden',
                boxShadow: '0 24px 60px rgba(0, 0, 0, 0.35)',
                border: '8px solid rgba(255, 255, 255, 0.15)',
              }}
            >
              <img
                src={HERO_SLIDES[currentSlide].image}
                alt="Organic Produce"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>

            {/* Yellow Sticker Badge */}
            <div
              style={{
                position: 'absolute',
                top: 20,
                right: 'clamp(10px, 12%, 40px)',
                width: 100,
                height: 100,
                borderRadius: '50%',
                backgroundColor: STOREFRONT_COLORS.yellow,
                color: STOREFRONT_COLORS.textDark,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                padding: 10,
                fontSize: 9.5,
                fontWeight: 800,
                lineHeight: 1.15,
                transform: 'rotate(12deg)',
                boxShadow: '0 6px 16px rgba(0, 0, 0, 0.2)',
              }}
            >
              <span style={{ fontSize: 13 }}>🌱</span>
              <span>{HERO_SLIDES[currentSlide].stickerTop}</span>
              <span style={{ fontSize: 8.5, opacity: 0.85, marginTop: 2 }}>{HERO_SLIDES[currentSlide].stickerYear}</span>
            </div>
          </div>
        </div>

        {/* Carousel Prev/Next Buttons */}
        <button
          onClick={() => setCurrentSlide((prev) => (prev === 0 ? HERO_SLIDES.length - 1 : prev - 1))}
          style={carouselNavBtnStyle('left')}
          aria-label="Previous"
        >
          <LeftOutlined />
        </button>
        <button
          onClick={() => setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length)}
          style={carouselNavBtnStyle('right')}
          aria-label="Next"
        >
          <RightOutlined />
        </button>
      </section>

      {/* ==========================================================
          SHOT 2: HORIZONTAL ANNOUNCEMENT TICKER
         ========================================================== */}
      <section
        style={{
          backgroundColor: isDark ? STOREFRONT_COLORS.darkCardBg : '#ffffff',
          borderBottom: `1px solid ${isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight}`,
          padding: '14px 20px',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            maxWidth: 1320,
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 20,
            whiteSpace: 'nowrap',
            fontSize: 13,
            color: isDark ? '#cbd5e1' : '#444444',
            fontWeight: 500,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircleOutlined style={{ color: STOREFRONT_COLORS.secondary }} />
            <span>100% Nông sản hữu cơ chuẩn VietGAP & GlobalGAP</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <DollarOutlined style={{ color: STOREFRONT_COLORS.primary }} />
            <span>Miễn phí vận chuyển cho đơn hàng từ 500.000 ₫</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CreditCardOutlined style={{ color: STOREFRONT_COLORS.secondary }} />
            <span>Thanh toán linh hoạt: COD, VNPay, Chuyển khoản</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CustomerServiceOutlined style={{ color: STOREFRONT_COLORS.primary }} />
            <span>Hỗ trợ tư vấn chuyên sâu 24/7: 1900 6868</span>
          </div>
        </div>
      </section>

      {/* ==========================================================
          SHOT 2: TWO PROMO BANNERS SIDE-BY-SIDE
         ========================================================== */}
      <section style={{ maxWidth: 1320, margin: '36px auto 0', padding: '0 20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24 }}>
          <PromoBanner
            bgColor={STOREFRONT_COLORS.secondary}
            tagline="NÔNG SẢN TƯƠI MỖI NGÀY !"
            titlePrefix="A favorite"
            serifSuffix="grocery's !"
            priceText="Chỉ từ 25.000 ₫ / Kg rau củ"
            buttonText="XEM NGAY"
            image="https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=500&q=80"
            onClick={() => {
              const el = document.getElementById('trending-products');
              el?.scrollIntoView({ behavior: 'smooth' });
            }}
          />

          <PromoBanner
            bgColor={STOREFRONT_COLORS.primary}
            tagline="ĐẶC SẢN HỮU CƠ TỰ NHIÊN !"
            titlePrefix="It's grocery"
            serifSuffix="is always !"
            priceText="Combo hạt sấy bổ dưỡng giảm 20%"
            buttonText="KHÁM PHÁ"
            image="https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=500&q=80"
            onClick={() => {
              const el = document.getElementById('trending-products');
              el?.scrollIntoView({ behavior: 'smooth' });
            }}
          />
        </div>
      </section>

      {/* ==========================================================
          SHOT 3: SHOP BY CATEGORY SECTION
         ========================================================== */}
      <section style={{ maxWidth: 1320, margin: '60px auto 0', padding: '0 20px' }}>
        <SectionHeader
          titlePrefix="Shop by"
          serifSuffix="category"
          subtitle="Khám phá danh mục nông sản tuyển chọn tươi ngon mỗi ngày"
        />

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: 20,
          }}
        >
          {DISPLAY_CATEGORIES.map((item) => {
            const matchedDbCat = dbCategories.find((c) => c.name.includes(item.dbName) || item.dbName.includes(c.name));
            const lineIcon = CategoryLineIcons[item.key] || DefaultLineIcon;

            return (
              <CategoryCard
                key={item.key}
                name={item.name}
                itemCountText={item.count}
                icon={lineIcon}
                onClick={() => {
                  if (matchedDbCat) {
                    setSearchParams({ category: matchedDbCat.name });
                  }
                  const el = document.getElementById('trending-products');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
              />
            );
          })}
        </div>
      </section>

      {/* ==========================================================
          SHOT 4: TRENDING PRODUCTS SECTION (5 COLUMNS)
         ========================================================== */}
      <section id="trending-products" style={{ maxWidth: 1320, margin: '68px auto 0', padding: '0 20px' }}>
        <SectionHeader
          align="left"
          titlePrefix="Trending"
          serifSuffix="products"
          subtitle={selectedCategory ? `Đang lọc theo danh mục: ${selectedCategory}` : 'Những nông sản được yêu thích nhất trong tuần'}
          actionText="TẤT CẢ SẢN PHẨM"
          onActionClick={() => {
            setSearchParams({});
            const el = document.getElementById('trending-products');
            el?.scrollIntoView({ behavior: 'smooth' });
          }}
        />

        {/* Active Filter Tags */}
        {hasActiveFilter && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
              marginBottom: 20,
              padding: '10px 16px',
              backgroundColor: isDark ? '#1e293b' : '#ffffff',
              borderRadius: 10,
              border: `1px solid ${isDark ? '#334155' : '#eee8e0'}`,
            }}
          >
            <span style={{ fontSize: 13, color: isDark ? '#94a3b8' : '#64748b', fontWeight: 600 }}>
              Đang lọc:
            </span>
            {selectedCategory && (
              <Tag
                closable
                onClose={() => {
                  const next = new URLSearchParams(searchParams);
                  next.delete('category');
                  setSearchParams(next);
                }}
                color="orange"
                style={{ borderRadius: 16, padding: '3px 12px', fontSize: 12, fontWeight: 600 }}
              >
                Danh mục: {selectedCategory}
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
                color="green"
                style={{ borderRadius: 16, padding: '3px 12px', fontSize: 12, fontWeight: 600 }}
              >
                Từ khóa: "{searchQuery}"
              </Tag>
            )}
            <Button
              type="link"
              size="small"
              onClick={() => setSearchParams({})}
              style={{ color: STOREFRONT_COLORS.primary, fontWeight: 700, padding: 0 }}
            >
              Xóa tất cả bộ lọc
            </Button>
          </div>
        )}

        {/* Zero-Result Search Empty State */}
        {isZeroResult ? (
          <div
            style={{
              backgroundColor: isDark ? '#1e293b' : '#ffffff',
              borderRadius: 16,
              padding: '60px 24px',
              textAlign: 'center',
              border: `1px dashed ${isDark ? '#334155' : '#cbd5e1'}`,
              margin: '20px 0',
            }}
          >
            <div style={{ fontSize: 44, marginBottom: 12 }}>🍃</div>
            <h3 style={{ fontSize: 19, fontWeight: 800, color: isDark ? '#ffffff' : '#222222', marginBottom: 8 }}>
              Không tìm thấy sản phẩm phù hợp
            </h3>
            <p style={{ fontSize: 14, color: isDark ? '#94a3b8' : '#64748b', maxWidth: 480, margin: '0 auto 20px', lineHeight: 1.6 }}>
              Rất tiếc, hiện tại không có sản phẩm nào khớp với{' '}
              {selectedCategory && <strong>danh mục "{selectedCategory}"</strong>}
              {selectedCategory && searchQuery && ' và '}
              {searchQuery && <strong>từ khóa "{searchQuery}"</strong>}.
            </p>
            <Button
              type="primary"
              size="large"
              onClick={() => setSearchParams({})}
              style={{
                backgroundColor: STOREFRONT_COLORS.primary,
                borderColor: STOREFRONT_COLORS.primary,
                borderRadius: 25,
                fontWeight: 700,
                height: 42,
                padding: '0 28px',
              }}
            >
              Xem toàn bộ nông sản
            </Button>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
              gap: 20,
            }}
          >
            {trendingProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                variant="standard"
                discountPercent={15}
                isWishlisted={wishlist.includes(p.id)}
                onToggleWishlist={toggleWishlist}
                onAddToCart={(prod, e) => handleAddToCart(prod, 1, e)}
                onQuickView={(prod) => setQuickViewProduct(prod)}
              />
            ))}
          </div>
        )}
      </section>

      {/* ==========================================================
          SHOT 5: DEAL OF THE DAY (4 CARDS WITH VERTICAL ACTIONS)
         ========================================================== */}
      <section style={{ maxWidth: 1320, margin: '68px auto 0', padding: '0 20px' }}>
        <SectionHeader
          align="left"
          titlePrefix="Deal of"
          serifSuffix="the day"
          subtitle="Ưu đãi chớp nhoáng với mức giá độc quyền dành riêng cho hôm nay"
          actionText="TẤT CẢ DEALS"
          onActionClick={() => {
            const el = document.getElementById('trending-products');
            el?.scrollIntoView({ behavior: 'smooth' });
          }}
          extraBadge={
            <div
              style={{
                backgroundColor: '#fee2e2',
                color: STOREFRONT_COLORS.primary,
                borderRadius: 20,
                padding: '4px 14px',
                fontSize: 12,
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <ClockCircleOutlined /> KẾT THÚC TRONG: 08 : 42 : 19
            </div>
          }
        />

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))',
            gap: 24,
          }}
        >
          {dealProducts.map((p, idx) => (
            <ProductCard
              key={p.id}
              product={p}
              variant="deal"
              discountPercent={20}
              isWishlisted={wishlist.includes(p.id)}
              onToggleWishlist={toggleWishlist}
              onAddToCart={(prod, e) => handleAddToCart(prod, 1, e)}
              onQuickView={(prod) => setQuickViewProduct(prod)}
              soldCount={18 + (idx * 3)}
              totalStock={30}
            />
          ))}
        </div>
      </section>

      {/* ==========================================================
          SHOT 6: BRAND LOGOS STRIP
         ========================================================== */}
      <section
        style={{
          maxWidth: 1320,
          margin: '64px auto 0',
          padding: '0 20px',
        }}
      >
        <div
          style={{
            backgroundColor: isDark ? STOREFRONT_COLORS.darkCardBg : '#ffffff',
            borderRadius: 12,
            padding: '24px 32px',
            border: `1px solid ${isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 30,
            flexWrap: 'wrap',
          }}
        >
          {BRANDS.map((brand) => (
            <div
              key={brand}
              style={{
                fontSize: 22,
                fontWeight: 900,
                letterSpacing: '0.12em',
                color: isDark ? '#64748b' : '#a8a29e',
                textTransform: 'uppercase',
                fontFamily: "'Trebuchet MS', sans-serif",
                cursor: 'pointer',
                transition: 'color 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = STOREFRONT_COLORS.primary;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = isDark ? '#64748b' : '#a8a29e';
              }}
            >
              {brand}
            </div>
          ))}
        </div>
      </section>

      {/* ==========================================================
          SHOT 6: BLACK FRIDAY DISCOUNT STRIP
         ========================================================== */}
      <section style={{ maxWidth: 1320, margin: '40px auto 0', padding: '0 20px' }}>
        <div
          style={{
            backgroundColor: '#1c1917',
            color: '#ffffff',
            borderRadius: 14,
            padding: '28px 36px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 20,
            boxShadow: '0 12px 30px rgba(0, 0, 0, 0.25)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            {/* Round yellow stamp */}
            <div
              style={{
                width: 70,
                height: 70,
                borderRadius: '50%',
                backgroundColor: STOREFRONT_COLORS.yellow,
                color: STOREFRONT_COLORS.textDark,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                fontWeight: 900,
                fontSize: 10,
                lineHeight: 1.1,
                transform: 'rotate(-8deg)',
              }}
            >
              <span>BLACK</span>
              <span style={{ fontSize: 13 }}>50%</span>
              <span>OFF</span>
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: STOREFRONT_COLORS.yellow, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                ƯU ĐÃI NÔNG SẢN ĐẶC BIỆT
              </div>
              <h3 style={{ fontSize: 22, fontWeight: 800, margin: '4px 0 0 0', color: '#ffffff' }}>
                Nhập mã <span style={{ color: STOREFRONT_COLORS.yellow }}>VEGIST50</span> để nhận ưu đãi giảm 50%
              </h3>
            </div>
          </div>

          <button
            onClick={() => {
              navigator.clipboard?.writeText('VEGIST50');
              message.success('Đã sao chép mã ưu đãi VEGIST50 !');
            }}
            style={{
              backgroundColor: STOREFRONT_COLORS.primary,
              color: '#ffffff',
              border: 'none',
              borderRadius: 30,
              padding: '12px 26px',
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 4px 12px rgba(203, 75, 39, 0.35)',
            }}
          >
            <TagOutlined /> SAO CHÉP MÃ NGAY
          </button>
        </div>
      </section>

      {/* ==========================================================
          SHOT 6: POSITIVE FOR STORY (BLOG SECTION - 4 CARDS)
         ========================================================== */}
      <section style={{ maxWidth: 1320, margin: '68px auto 0', padding: '0 20px' }}>
        <SectionHeader
          titlePrefix="Positive"
          serifSuffix="for story"
          subtitle="Góc chia sẻ kiến thức sống xanh, dinh dưỡng hữu cơ và mẹo nấu ăn ngon"
        />

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: 24,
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
              onReadMore={() => message.info(`Đang mở bài viết: ${post.title}`)}
            />
          ))}
        </div>
      </section>

      {/* ==========================================================
          MODAL: QUICK VIEW PRODUCT (Interactive Fly-To-Cart)
         ========================================================== */}
      <QuickViewModal
        open={!!quickViewProduct}
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        isWishlisted={quickViewProduct ? wishlist.includes(quickViewProduct.id) : false}
        onToggleWishlist={toggleWishlist}
        onAddToCart={(prod, qty, e) => handleAddToCart(prod, qty, e)}
      />
    </div>
  );
};

// Carousel navigation button helper
function carouselNavBtnStyle(direction: 'left' | 'right'): React.CSSProperties {
  return {
    position: 'absolute',
    [direction]: 20,
    top: '50%',
    transform: 'translateY(-50%)',
    width: 44,
    height: 44,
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
