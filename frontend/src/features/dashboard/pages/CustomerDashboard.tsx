import React, { useState, useEffect, useMemo } from 'react';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { message, Button, Tag } from 'antd';
import {
  LeftOutlined,
  RightOutlined,
  ShoppingCartOutlined,
  CheckCircleOutlined,
  SafetyOutlined,
  CreditCardOutlined,
  TagOutlined,
} from '@ant-design/icons';
import { useNavigate, useSearchParams } from 'react-router-dom';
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
  STOREFRONT_FONTS,
  SectionHeader,
  ProductCard,
  CategoryCard,
  BlogCard,
  PromoBanner,
  QuickViewModal,
} from '../../../components/storefront';

const HERO_SLIDES = [
  {
    id: 1,
    prefix: 'Siêu thị mini StockFlow',
    serifSuffix: 'Thực phẩm tươi mỗi ngày',
    price: 'Giá niêm yết minh bạch · Mua sắm tiện lợi',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80',
    stickerTop: 'TƯƠI MỚI',
    stickerYear: 'STOCKFLOW 2026',
    bgColor: STOREFRONT_COLORS.primary,
  },
  {
    id: 2,
    prefix: 'Rau củ & Trái cây sạch',
    serifSuffix: 'Chọn lọc mỗi sáng',
    price: 'Hạn sử dụng rõ ràng theo từng lô FEFO',
    image: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=800&q=80',
    stickerTop: 'RAU CỦ TƯƠI',
    stickerYear: 'FEFO 2026',
    bgColor: STOREFRONT_COLORS.secondary,
  },
  {
    id: 3,
    prefix: 'Hàng tiêu dùng thiết yếu',
    serifSuffix: 'Sữa, đồ uống & gia vị',
    price: 'Nhập mã CHAO2026 giảm 10% đơn từ 150.000 ₫',
    image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=800&q=80',
    stickerTop: 'ƯU ĐÃI 10%',
    stickerYear: 'CHAO2026',
    bgColor: STOREFRONT_COLORS.primaryDark,
  },
];

const CategoryBoxIcon = (
  <svg
    width="36"
    height="36"
    viewBox="0 0 24 24"
    fill="none"
    stroke={STOREFRONT_COLORS.secondary}
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
    <line x1="3" y1="6" x2="21" y2="6" />
    <path d="M16 10a4 4 0 0 1-8 0" />
  </svg>
);

export const CustomerDashboard: React.FC = () => {
  useDocumentTitle('Trang Chủ - Siêu Thị Mini StockFlow');
  const { isDark } = useTheme();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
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
  const trendingProducts = useMemo(() => displayProducts.slice(0, 5), [displayProducts]);
  const featuredProducts = useMemo(
    () => (hasActiveFilter ? displayProducts.slice(5, 9) : dbProducts.slice(5, 9)),
    [hasActiveFilter, displayProducts, dbProducts]
  );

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
    <div style={{ backgroundColor: isDark ? STOREFRONT_COLORS.darkBg : STOREFRONT_COLORS.bgLight, minHeight: '100vh', paddingBottom: 40 }}>
      {/* HERO CAROUSEL */}
      <section
        onMouseEnter={() => setIsSlidePaused(true)}
        onMouseLeave={() => setIsSlidePaused(false)}
        style={{
          position: 'relative',
          backgroundColor: HERO_SLIDES[currentSlide].bgColor,
          color: '#ffffff',
          overflow: 'hidden',
          padding: '56px 24px 64px',
          minHeight: 460,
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
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            alignItems: 'center',
            gap: 40,
            position: 'relative',
            zIndex: 2,
          }}
        >
          <div style={{ maxWidth: 540 }}>
            <h1
              style={{
                color: '#ffffff',
                fontSize: 'clamp(32px, 4.5vw, 52px)',
                fontWeight: 800,
                lineHeight: 1.12,
                margin: '0 0 14px 0',
                letterSpacing: '-0.025em',
              }}
            >
              {HERO_SLIDES[currentSlide].prefix}
              <br />
              <span
                style={{
                  fontFamily: STOREFRONT_FONTS.sans,
                  fontWeight: 500,
                  color: '#d1fae5',
                }}
              >
                {HERO_SLIDES[currentSlide].serifSuffix}
              </span>
            </h1>

            <p style={{ fontSize: 16.5, color: 'rgba(255, 255, 255, 0.92)', margin: '0 0 26px 0', fontWeight: 400 }}>
              {HERO_SLIDES[currentSlide].price}
            </p>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                style={{
                  backgroundColor: '#0f172a',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: 10,
                  padding: '12px 24px',
                  fontSize: 13.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <ShoppingCartOutlined style={{ fontSize: 15 }} />
                Mua sắm ngay
              </button>
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('trending-products');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
                style={{
                  backgroundColor: 'rgba(255,255,255,0.16)',
                  color: '#ffffff',
                  border: '1px solid rgba(255,255,255,0.4)',
                  borderRadius: 10,
                  padding: '12px 20px',
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Xem sản phẩm nổi bật
              </button>
            </div>
          </div>

          <div style={{ position: 'relative', display: 'flex', justifyContent: 'center' }}>
            <div
              style={{
                width: 'clamp(260px, 32vw, 390px)',
                height: 'clamp(260px, 32vw, 390px)',
                borderRadius: 24,
                overflow: 'hidden',
                boxShadow: '0 20px 50px rgba(0, 0, 0, 0.28)',
                border: '4px solid rgba(255, 255, 255, 0.22)',
              }}
            >
              <img
                src={HERO_SLIDES[currentSlide].image}
                alt={HERO_SLIDES[currentSlide].prefix}
                loading="eager"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>

            <div
              style={{
                position: 'absolute',
                bottom: 16,
                right: 'clamp(8px, 10%, 28px)',
                borderRadius: 8,
                backgroundColor: '#ffffff',
                color: STOREFRONT_COLORS.primaryDark,
                padding: '8px 14px',
                fontSize: 11.5,
                fontWeight: 800,
                lineHeight: 1.25,
                textAlign: 'center',
                boxShadow: '0 6px 16px rgba(0, 0, 0, 0.16)',
              }}
            >
              <div>{HERO_SLIDES[currentSlide].stickerTop}</div>
              <div style={{ fontSize: 10, fontWeight: 600, opacity: 0.8 }}>
                {HERO_SLIDES[currentSlide].stickerYear}
              </div>
            </div>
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
      </section>

      {/* HONEST VALUE BAR (Wraps cleanly on narrow screens) */}
      <section
        style={{
          backgroundColor: isDark ? STOREFRONT_COLORS.darkCardBg : '#ffffff',
          borderBottom: `1px solid ${isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight}`,
          padding: '16px 24px',
        }}
      >
        <div
          style={{
            maxWidth: 1320,
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-around',
            flexWrap: 'wrap',
            gap: '12px 24px',
            fontSize: 13.5,
            color: isDark ? '#cbd5e1' : '#334155',
            fontWeight: 500,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircleOutlined style={{ color: STOREFRONT_COLORS.primary }} />
            <span>Hàng thiết yếu đa dạng, giá niêm yết rõ ràng</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <SafetyOutlined style={{ color: STOREFRONT_COLORS.primary }} />
            <span>Quản lý hạn sử dụng theo lô FEFO</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CreditCardOutlined style={{ color: STOREFRONT_COLORS.primary }} />
            <span>Mua trực tuyến & thanh toán linh hoạt</span>
          </div>
        </div>
      </section>

      {/* TWO PROMO BANNERS */}
      <section style={{ maxWidth: 1320, margin: '36px auto 0', padding: '0 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
          <PromoBanner
            bgColor={STOREFRONT_COLORS.secondary}
            tagline="CHỌN LỌC MỖI NGÀY"
            titlePrefix="Thực phẩm tươi &"
            serifSuffix="rau củ sạch"
            priceText="Cập nhật tồn kho & hạn dùng minh bạch"
            buttonText="Xem sản phẩm"
            image="https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=500&q=80"
            onClick={() => navigate('/shop')}
          />

          <PromoBanner
            bgColor={STOREFRONT_COLORS.primary}
            tagline="TIỆN LỢI GIA ĐÌNH"
            titlePrefix="Đồ uống, sữa &"
            serifSuffix="gia vị thiết yếu"
            priceText="Đặt hàng nhanh, dễ dàng mua lại đơn cũ"
            buttonText="Khám phá ngay"
            image="https://images.unsplash.com/photo-1550583724-b2692b85b150?w=500&q=80"
            onClick={() => navigate('/shop')}
          />
        </div>
      </section>

      {/* REAL CATEGORIES FROM DATABASE */}
      {visibleCategories.length > 0 && (
        <section id="categories" style={{ maxWidth: 1320, margin: '56px auto 0', padding: '0 24px' }}>
          <SectionHeader
            titlePrefix="Danh mục"
            serifSuffix="sản phẩm"
            subtitle="Chọn nhanh nhóm hàng thiết yếu đang kinh doanh tại StockFlow"
          />

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
              gap: 18,
            }}
          >
            {visibleCategories.map((cat) => (
              <CategoryCard
                key={cat.id}
                name={cat.name}
                itemCountText={cat.countText}
                icon={CategoryBoxIcon}
                onClick={() => navigate(`/shop?category=${cat.id}`)}
              />
            ))}
          </div>
        </section>
      )}

      {/* TRENDING / CATALOG PRODUCTS */}
      <section id="trending-products" style={{ maxWidth: 1320, margin: '60px auto 0', padding: '0 24px' }}>
        <div id="all-products" />
        <SectionHeader
          align="left"
          titlePrefix="Sản phẩm"
          serifSuffix="nổi bật"
          subtitle={
            selectedCategoryLabel
              ? `Đang lọc theo danh mục: ${selectedCategoryLabel}`
              : 'Các mặt hàng tiêu dùng đang có mặt trên kệ StockFlow'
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
              marginBottom: 20,
              padding: '10px 16px',
              backgroundColor: isDark ? STOREFRONT_COLORS.darkCardBg : '#ffffff',
              borderRadius: 10,
              border: `1px solid ${isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight}`,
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
              style={{ color: STOREFRONT_COLORS.primary, fontWeight: 700, padding: 0 }}
            >
              Xóa tất cả bộ lọc
            </Button>
          </div>
        )}

        {isZeroResult ? (
          <div
            style={{
              backgroundColor: isDark ? STOREFRONT_COLORS.darkCardBg : '#ffffff',
              borderRadius: 12,
              padding: '56px 24px',
              textAlign: 'center',
              border: `1px dashed ${isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight}`,
              margin: '16px 0',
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
                backgroundColor: STOREFRONT_COLORS.primary,
                borderColor: STOREFRONT_COLORS.primary,
                borderRadius: 10,
                fontWeight: 700,
              }}
            >
              Xem toàn bộ sản phẩm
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
                isWishlisted={wishlistIds.has(p.id)}
                onToggleWishlist={handleToggleWishlist}
                onAddToCart={(prod, e) => handleAddToCart(prod, 1, e)}
                onQuickView={(prod) => setQuickViewProduct(prod)}
              />
            ))}
          </div>
        )}
      </section>

      {/* HONEST FEATURED PICKS (No fake discounts, countdowns, or sold counts) */}
      {featuredProducts.length > 0 && (
        <section id="featured-products" style={{ maxWidth: 1320, margin: '60px auto 0', padding: '0 24px' }}>
          <SectionHeader
            align="left"
            titlePrefix="Gợi ý"
            serifSuffix="mua sắm"
            subtitle="Thêm lựa chọn thiết yếu cho giỏ hàng gia đình hôm nay"
            actionText="Mở cửa hàng"
            onActionClick={() => navigate('/shop')}
          />

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              gap: 20,
            }}
          >
            {featuredProducts.map((p) => (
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
        </section>
      )}

      {/* REAL COUPON BANNER (CHAO2026) */}
      <section style={{ maxWidth: 1320, margin: '56px auto 0', padding: '0 24px' }}>
        <div
          style={{
            backgroundColor: '#0f172a',
            color: '#ffffff',
            borderRadius: 14,
            padding: '28px 32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 20,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: 14,
                backgroundColor: STOREFRONT_COLORS.primary,
                color: '#ffffff',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: 11,
                lineHeight: 1.15,
                flexShrink: 0,
              }}
            >
              <span>GIẢM</span>
              <span style={{ fontSize: 18 }}>10%</span>
            </div>

            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: '#6ee7b7', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                Ưu đãi thành viên mới
              </div>
              <h3 style={{ fontSize: 'clamp(17px, 2.2vw, 22px)', fontWeight: 700, margin: '4px 0 0 0', color: '#ffffff' }}>
                Nhập mã <span style={{ color: '#6ee7b7' }}>CHAO2026</span> giảm 10% tối đa 50.000 ₫ (đơn từ 150.000 ₫)
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText('CHAO2026');
              message.success('Đã sao chép mã ưu đãi CHAO2026!');
            }}
            style={{
              backgroundColor: STOREFRONT_COLORS.primary,
              color: '#ffffff',
              border: 'none',
              borderRadius: 10,
              padding: '12px 22px',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <TagOutlined /> Sao chép mã ngay
          </button>
        </div>
      </section>

      {/* BLOG SECTION */}
      <section style={{ maxWidth: 1320, margin: '60px auto 0', padding: '0 24px' }}>
        <SectionHeader
          titlePrefix="Cẩm nang"
          serifSuffix="mua sắm"
          subtitle="Mẹo bảo quản thực phẩm và lên kế hoạch đi chợ gọn gàng mỗi tuần"
          actionText="Xem thêm"
          align="left"
          onActionClick={() => navigate('/blogs')}
        />

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: 20,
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
