import React, { useState, useMemo } from 'react';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Slider,
  Checkbox,
  Select,
  Pagination,
  Breadcrumb,
  Empty,
  Button,
  Drawer,
  Grid,
  Tag,
  Tooltip,
} from 'antd';
import {
  FilterOutlined,
  AppstoreOutlined,
  UnorderedListOutlined,
  ReloadOutlined,
  CheckCircleOutlined,
  ShoppingOutlined,
  HeartOutlined,
  HeartFilled,
  EyeOutlined,
} from '@ant-design/icons';
import { useGetProductsQuery } from '../productApi';
import { useGetCategoriesQuery } from '../../categories/categoryApi';
import type { ProductDto } from '../types';
import { ProductCard } from '../../../components/storefront/ProductCard';
import { QuickViewModal } from '../../../components/storefront/QuickViewModal';
import { StarRating } from '../../../components/storefront/StarRating';
import { STOREFRONT_COLORS } from '../../../components/storefront/tokens';
import { useTheme } from '../../../context/ThemeContext';
import { useFlyToCart } from '../../../context/FlyToCartContext';
import { useAppDispatch } from '../../../store/hooks';
import { addToCart } from '../../cart/cartSlice';

const { Option } = Select;
const { useBreakpoint } = Grid;

export const ShopPage: React.FC = () => {
  useDocumentTitle('Cửa Hàng Nông Sản Hữu Cơ VietGAP');
  const { isDark } = useTheme();
  const screens = useBreakpoint();
  const isMobile = screens.md === false;
  const dispatch = useAppDispatch();
  const { triggerFlyToCart } = useFlyToCart();

  const [searchParams, setSearchParams] = useSearchParams();

  // URL Query Params state sync
  const initialCategory = searchParams.get('category') ? Number(searchParams.get('category')) : null;

  const [selectedCategory, setSelectedCategory] = useState<number | null>(initialCategory);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 500000]);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<string>('newest');
  const [viewMode, setViewMode] = useState<'grid4' | 'grid3' | 'list'>('grid4');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<ProductDto | null>(null);
  const [wishlist, setWishlist] = useState<Record<number, boolean>>({});

  // Sync state when URL params change
  const searchKey = searchParams.toString();
  const [prevSearchKey, setPrevSearchKey] = useState(searchKey);
  if (searchKey !== prevSearchKey) {
    setPrevSearchKey(searchKey);
    const cat = searchParams.get('category');
    if (cat) setSelectedCategory(Number(cat));
    const q = searchParams.get('q') || searchParams.get('search');
    if (q !== null && q !== undefined) {
      setCurrentPage(1);
    }
  }

  // Data queries
  const { data: categories = [] } = useGetCategoriesQuery();
  const { data: allProducts = [], isLoading: productsLoading } = useGetProductsQuery({ isActive: true });

  const formatMoney = (val: number) => {
    return new Intl.NumberFormat('vi-VN').format(val) + ' ₫';
  };

  const handleToggleWishlist = (id: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setWishlist((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAddToCart = (product: ProductDto, qty = 1, e?: React.MouseEvent) => {
    if (e && product.imageUrl) {
      e.stopPropagation();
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
        quantity: qty,
      })
    );
  };

  // Filter & Sort Logic
  const filteredProducts = useMemo(() => {
    const q = (searchParams.get('q') || searchParams.get('search') || '').trim().toLowerCase();

    return allProducts.filter((p) => {
      // Category filter
      if (selectedCategory !== null && p.categoryId !== selectedCategory) {
        return false;
      }
      // Search keyword
      if (q && !p.name.toLowerCase().includes(q) && !(p.categoryName?.toLowerCase().includes(q))) {
        return false;
      }
      // Price range
      if (p.sellingPrice < priceRange[0] || p.sellingPrice > priceRange[1]) {
        return false;
      }
      // In stock only (based on isActive)
      if (inStockOnly && !p.isActive) {
        return false;
      }
      return true;
    }).sort((a, b) => {
      switch (sortBy) {
        case 'price_asc':
          return a.sellingPrice - b.sellingPrice;
        case 'price_desc':
          return b.sellingPrice - a.sellingPrice;
        case 'name_asc':
          return a.name.localeCompare(b.name, 'vi');
        case 'name_desc':
          return b.name.localeCompare(a.name, 'vi');
        case 'newest':
        default:
          return b.id - a.id;
      }
    });
  }, [allProducts, selectedCategory, searchParams, priceRange, inStockOnly, sortBy]);

  // Paginated items
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, currentPage, pageSize]);

  const handleResetFilters = () => {
    setSelectedCategory(null);
    setPriceRange([0, 500000]);
    setInStockOnly(false);
    setSortBy('newest');
    setCurrentPage(1);
    setSearchParams({});
  };

  const handleCategorySelect = (catId: number | null) => {
    setSelectedCategory(catId);
    setCurrentPage(1);
    if (catId) {
      setSearchParams((prev) => {
        prev.set('category', catId.toString());
        return prev;
      });
    } else {
      setSearchParams((prev) => {
        prev.delete('category');
        return prev;
      });
    }
  };

  // Filter Sidebar Content (used in both desktop sidebar & mobile drawer)
  const FilterSidebarContent = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      {/* 1. Category Tree */}
      <div
        style={{
          backgroundColor: isDark ? '#1e293b' : '#ffffff',
          borderRadius: 12,
          padding: '20px 22px',
          border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
          boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
        }}
      >
        <div
          style={{
            fontSize: 15,
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            color: isDark ? '#ffffff' : '#222222',
            paddingBottom: 12,
            borderBottom: `2px solid ${STOREFRONT_COLORS.primary}`,
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span>Danh Mục Nông Sản</span>
          <span style={{ fontSize: 12, color: STOREFRONT_COLORS.primary, fontWeight: 700 }}>
            {categories.length}
          </span>
        </div>

        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <li>
            <div
              onClick={() => handleCategorySelect(null)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                borderRadius: 8,
                cursor: 'pointer',
                backgroundColor: selectedCategory === null ? (isDark ? '#334155' : '#fcedea') : 'transparent',
                color: selectedCategory === null ? STOREFRONT_COLORS.primary : isDark ? '#cbd5e1' : '#444444',
                fontWeight: selectedCategory === null ? 700 : 500,
                fontSize: 13.5,
                transition: 'all 0.2s ease',
              }}
            >
              <span>Tất cả sản phẩm</span>
              <span
                style={{
                  fontSize: 11,
                  backgroundColor: selectedCategory === null ? STOREFRONT_COLORS.primary : isDark ? '#334155' : '#f0ede6',
                  color: selectedCategory === null ? '#ffffff' : isDark ? '#94a3b8' : '#777777',
                  padding: '2px 8px',
                  borderRadius: 10,
                  fontWeight: 600,
                }}
              >
                {allProducts.length}
              </span>
            </div>
          </li>

          {categories.map((cat) => {
            const count = allProducts.filter((p) => p.categoryId === cat.id).length;
            const isSelected = selectedCategory === cat.id;

            return (
              <li key={cat.id}>
                <div
                  onClick={() => handleCategorySelect(cat.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    borderRadius: 8,
                    cursor: 'pointer',
                    backgroundColor: isSelected ? (isDark ? '#334155' : '#fcedea') : 'transparent',
                    color: isSelected ? STOREFRONT_COLORS.primary : isDark ? '#cbd5e1' : '#444444',
                    fontWeight: isSelected ? 700 : 500,
                    fontSize: 13.5,
                    transition: 'all 0.2s ease',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {isSelected && <CheckCircleOutlined style={{ fontSize: 12, color: STOREFRONT_COLORS.primary }} />}
                    {cat.name}
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      backgroundColor: isSelected ? STOREFRONT_COLORS.primary : isDark ? '#334155' : '#f0ede6',
                      color: isSelected ? '#ffffff' : isDark ? '#94a3b8' : '#777777',
                      padding: '2px 8px',
                      borderRadius: 10,
                      fontWeight: 600,
                    }}
                  >
                    {count}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {/* 2. Price Range Filter */}
      <div
        style={{
          backgroundColor: isDark ? '#1e293b' : '#ffffff',
          borderRadius: 12,
          padding: '20px 22px',
          border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
          boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
        }}
      >
        <div
          style={{
            fontSize: 15,
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            color: isDark ? '#ffffff' : '#222222',
            paddingBottom: 12,
            borderBottom: `2px solid ${STOREFRONT_COLORS.primary}`,
            marginBottom: 16,
          }}
        >
          Khoảng Giá (VND)
        </div>

        <Slider
          range
          min={0}
          max={500000}
          step={10000}
          value={priceRange}
          onChange={(val) => {
            setPriceRange(val as [number, number]);
            setCurrentPage(1);
          }}
          trackStyle={[{ backgroundColor: STOREFRONT_COLORS.primary }]}
          handleStyle={[
            { borderColor: STOREFRONT_COLORS.primary, backgroundColor: '#ffffff' },
            { borderColor: STOREFRONT_COLORS.primary, backgroundColor: '#ffffff' },
          ]}
        />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: STOREFRONT_COLORS.primary }}>
            {formatMoney(priceRange[0])}
          </span>
          <span style={{ fontSize: 12, color: isDark ? '#94a3b8' : '#999999' }}>-</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: STOREFRONT_COLORS.primary }}>
            {formatMoney(priceRange[1])}
          </span>
        </div>
      </div>

      {/* 3. Availability & Rating */}
      <div
        style={{
          backgroundColor: isDark ? '#1e293b' : '#ffffff',
          borderRadius: 12,
          padding: '20px 22px',
          border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
          boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
        }}
      >
        <div
          style={{
            fontSize: 15,
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            color: isDark ? '#ffffff' : '#222222',
            paddingBottom: 12,
            borderBottom: `2px solid ${STOREFRONT_COLORS.primary}`,
            marginBottom: 16,
          }}
        >
          Tình Trạng Hàng
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Checkbox
            checked={inStockOnly}
            onChange={(e) => {
              setInStockOnly(e.target.checked);
              setCurrentPage(1);
            }}
          >
            <span style={{ fontSize: 13.5, color: isDark ? '#cbd5e1' : '#444444', fontWeight: 500 }}>
              Chỉ xem sản phẩm Đang kinh doanh
            </span>
          </Checkbox>
        </div>

        <div style={{ marginTop: 20 }}>
          <Button
            icon={<ReloadOutlined />}
            onClick={handleResetFilters}
            block
            style={{
              borderColor: STOREFRONT_COLORS.primary,
              color: STOREFRONT_COLORS.primary,
              fontWeight: 600,
              height: 38,
              borderRadius: 8,
            }}
          >
            Xóa tất cả bộ lọc
          </Button>
        </div>
      </div>

      {/* 4. Mini Promo Badge */}
      <div
        style={{
          background: 'linear-gradient(135deg, #cb4b27 0%, #a83818 100%)',
          borderRadius: 12,
          padding: '22px 18px',
          color: '#ffffff',
          textAlign: 'center',
          boxShadow: '0 8px 20px rgba(203, 75, 39, 0.25)',
        }}
      >
        <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#ffdd78' }}>
          Đặc Quyền Hội Viên
        </div>
        <div style={{ fontSize: 18, fontWeight: 800, margin: '6px 0 10px', lineHeight: 1.3 }}>
          Freeship Đơn Từ 299k
        </div>
        <p style={{ fontSize: 12, opacity: 0.9, lineHeight: 1.5, marginBottom: 14 }}>
          Thu hoạch sáng sớm từ vườn hữu cơ Đà Lạt & Mộc Châu. Giao nhanh 2h.
        </p>
        <div
          style={{
            display: 'inline-block',
            backgroundColor: '#ffffff',
            color: '#cb4b27',
            padding: '5px 14px',
            borderRadius: 20,
            fontSize: 12,
            fontWeight: 800,
          }}
        >
          VEGIST100
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', backgroundColor: isDark ? '#0f172a' : '#faf8f5', paddingBottom: 60 }}>
      {/* ==========================================================
          1. BREADCRUMB & HERO BANNER
         ========================================================== */}
      <div
        style={{
          backgroundColor: isDark ? '#090d16' : '#f4eee4',
          borderBottom: isDark ? '1px solid #1e293b' : '1px solid #ece7dd',
          padding: '28px 24px 32px',
        }}
      >
        <div style={{ maxWidth: 1320, margin: '0 auto' }}>
          <Breadcrumb
            separator=">"
            items={[
              { title: <Link to="/" style={{ color: STOREFRONT_COLORS.primary, fontWeight: 600 }}>Trang chủ</Link> },
              { title: <span style={{ color: isDark ? '#94a3b8' : '#666666' }}>Cửa hàng</span> },
              ...(selectedCategory
                ? [
                    {
                      title: (
                        <span style={{ fontWeight: 700, color: isDark ? '#f8fafc' : '#222222' }}>
                          {categories.find((c) => c.id === selectedCategory)?.name || 'Danh mục'}
                        </span>
                      ),
                    },
                  ]
                : []),
            ]}
          />

          <div style={{ marginTop: 14, display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'flex-start' : 'center', gap: 14 }}>
            <div>
              <h1
                style={{
                  fontFamily: "'Playfair Display', Georgia, serif",
                  fontSize: isMobile ? 26 : 34,
                  fontWeight: 900,
                  color: isDark ? '#ffffff' : '#222222',
                  margin: 0,
                  lineHeight: 1.2,
                }}
              >
                Cửa Hàng Nông Sản Hữu Cơ <span style={{ fontStyle: 'italic', color: STOREFRONT_COLORS.primary }}>Vegist</span>
              </h1>
              <p style={{ margin: '6px 0 0', color: isDark ? '#94a3b8' : '#666666', fontSize: 14 }}>
                100% Nông sản tươi ngon chuẩn VietGAP, thu hoạch và giao ngay trong ngày
              </p>
            </div>

            {isMobile && (
              <Button
                type="primary"
                icon={<FilterOutlined />}
                onClick={() => setMobileFilterOpen(true)}
                style={{
                  backgroundColor: STOREFRONT_COLORS.primary,
                  borderColor: STOREFRONT_COLORS.primary,
                  borderRadius: 20,
                  height: 38,
                  fontWeight: 700,
                }}
              >
                Bộ lọc tìm kiếm ({filteredProducts.length})
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* ==========================================================
          2. MAIN CATALOG BODY (2 Columns: Left Sidebar + Right Grid)
         ========================================================== */}
      <div style={{ maxWidth: 1320, margin: '32px auto 0', padding: '0 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '280px 1fr', gap: 32 }}>
          {/* Desktop Left Sidebar */}
          {!isMobile && (
            <aside style={{ display: 'flex', flexDirection: 'column' }}>
              {FilterSidebarContent}
            </aside>
          )}

          {/* Right Product Grid Area */}
          <main style={{ minWidth: 0 }}>
            {/* Top Toolbar */}
            <div
              style={{
                backgroundColor: isDark ? '#1e293b' : '#ffffff',
                borderRadius: 12,
                padding: '14px 20px',
                border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
                boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                marginBottom: 20,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, color: isDark ? '#cbd5e1' : '#555555' }}>
                <span>Hiển thị</span>
                <strong style={{ color: STOREFRONT_COLORS.primary }}>{filteredProducts.length}</strong>
                <span>sản phẩm</span>
              </div>

              {/* Active Filter Tags */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                {selectedCategory !== null && (
                  <Tag
                    closable
                    onClose={() => handleCategorySelect(null)}
                    color="volcano"
                    style={{ borderRadius: 12, padding: '2px 10px', fontSize: 12 }}
                  >
                    Danh mục: {categories.find((c) => c.id === selectedCategory)?.name}
                  </Tag>
                )}
                {(priceRange[0] > 0 || priceRange[1] < 500000) && (
                  <Tag
                    closable
                    onClose={() => setPriceRange([0, 500000])}
                    color="green"
                    style={{ borderRadius: 12, padding: '2px 10px', fontSize: 12 }}
                  >
                    Giá: {formatMoney(priceRange[0])} - {formatMoney(priceRange[1])}
                  </Tag>
                )}
                {inStockOnly && (
                  <Tag
                    closable
                    onClose={() => setInStockOnly(false)}
                    color="blue"
                    style={{ borderRadius: 12, padding: '2px 10px', fontSize: 12 }}
                  >
                    Đang kinh doanh
                  </Tag>
                )}
              </div>

              {/* Sort By & View Mode */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 13, color: isDark ? '#94a3b8' : '#777777', fontWeight: 500 }}>
                    Sắp xếp:
                  </span>
                  <Select
                    value={sortBy}
                    onChange={(val) => setSortBy(val)}
                    style={{ width: 170 }}
                    size="middle"
                  >
                    <Option value="newest">Mới nhất</Option>
                    <Option value="price_asc">Giá tăng dần</Option>
                    <Option value="price_desc">Giá giảm dần</Option>
                    <Option value="name_asc">Tên: A đến Z</Option>
                    <Option value="name_desc">Tên: Z đến A</Option>
                  </Select>
                </div>

                {!isMobile && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Tooltip title="Lưới 4 cột">
                      <Button
                        type={viewMode === 'grid4' ? 'primary' : 'text'}
                        icon={<AppstoreOutlined />}
                        onClick={() => setViewMode('grid4')}
                        style={{
                          backgroundColor: viewMode === 'grid4' ? STOREFRONT_COLORS.primary : 'transparent',
                        }}
                      />
                    </Tooltip>
                    <Tooltip title="Dạng danh sách">
                      <Button
                        type={viewMode === 'list' ? 'primary' : 'text'}
                        icon={<UnorderedListOutlined />}
                        onClick={() => setViewMode('list')}
                        style={{
                          backgroundColor: viewMode === 'list' ? STOREFRONT_COLORS.primary : 'transparent',
                        }}
                      />
                    </Tooltip>
                  </div>
                )}
              </div>
            </div>

            {/* Product Listing Grid / List */}
            {productsLoading ? (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: isMobile
                    ? 'repeat(2, 1fr)'
                    : viewMode === 'grid4'
                    ? 'repeat(4, 1fr)'
                    : 'repeat(3, 1fr)',
                  gap: 20,
                }}
              >
                {[...Array(8)].map((_, i) => (
                  <div
                    key={i}
                    style={{
                      backgroundColor: isDark ? '#1e293b' : '#ffffff',
                      borderRadius: 12,
                      padding: 16,
                      height: 320,
                      animation: 'pulse 1.5s infinite',
                      border: isDark ? '1px solid #334155' : '1px solid #f0ede6',
                    }}
                  />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              /* Empty State */
              <div
                style={{
                  backgroundColor: isDark ? '#1e293b' : '#ffffff',
                  borderRadius: 12,
                  padding: '60px 24px',
                  textAlign: 'center',
                  border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
                }}
              >
                <Empty
                  description={
                    <div>
                      <h3 style={{ fontSize: 18, fontWeight: 700, color: isDark ? '#ffffff' : '#222222', marginBottom: 6 }}>
                        Không tìm thấy sản phẩm phù hợp
                      </h3>
                      <p style={{ color: isDark ? '#94a3b8' : '#777777', fontSize: 14 }}>
                        Hãy thử điều chỉnh lại bộ lọc giá hoặc danh mục để tìm kiếm nông sản phù hợp.
                      </p>
                    </div>
                  }
                >
                  <Button
                    type="primary"
                    onClick={handleResetFilters}
                    style={{
                      backgroundColor: STOREFRONT_COLORS.primary,
                      borderColor: STOREFRONT_COLORS.primary,
                      borderRadius: 20,
                      height: 40,
                      padding: '0 24px',
                      fontWeight: 700,
                    }}
                  >
                    Xóa tất cả bộ lọc
                  </Button>
                </Empty>
              </div>
            ) : viewMode === 'list' && !isMobile ? (
              /* List View Mode */
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {paginatedProducts.map((p) => {
                  const isWish = !!wishlist[p.id];
                  const originalPrice = p.sellingPrice * 1.15;

                  return (
                    <div
                      key={p.id}
                      style={{
                        backgroundColor: isDark ? '#1e293b' : '#ffffff',
                        borderRadius: 12,
                        padding: '16px 20px',
                        border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 20,
                        transition: 'box-shadow 0.2s ease',
                      }}
                    >
                      <Link
                        to={`/products/${p.id}`}
                        style={{
                          width: 120,
                          height: 120,
                          borderRadius: 8,
                          overflow: 'hidden',
                          backgroundColor: isDark ? '#0f172a' : '#f8f9fa',
                          flexShrink: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <img
                          src={p.imageUrl || 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=500&q=80'}
                          alt={p.name}
                          style={{ width: '100%', height: '100%', objectFit: 'contain', padding: 6 }}
                        />
                      </Link>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 12, color: STOREFRONT_COLORS.secondary, fontWeight: 700, marginBottom: 4 }}>
                          {p.categoryName || 'Organic Farm'}
                        </div>
                        <h3 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 6px 0' }}>
                          <Link to={`/products/${p.id}`} style={{ color: isDark ? '#ffffff' : '#222222', textDecoration: 'none' }}>
                            {p.name}
                          </Link>
                        </h3>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                          <StarRating count={5} size={12} />
                          <span style={{ fontSize: 12, color: isDark ? '#94a3b8' : '#777777' }}>
                            | Đơn vị: <strong>{p.unit || 'Kg'}</strong>
                          </span>
                        </div>
                        <p style={{ fontSize: 13, color: isDark ? '#94a3b8' : '#666666', margin: 0, lineHeight: 1.5, maxHeight: 40, overflow: 'hidden' }}>
                          Thu hoạch tươi sạch từ nông trại hữu cơ chuẩn VietGAP. Không sử dụng thuốc trừ sâu hóa học và chất bảo quản.
                        </p>
                      </div>

                      <div style={{ textAlign: 'right', flexShrink: 0, paddingLeft: 16, borderLeft: isDark ? '1px solid #334155' : '1px solid #f0ede6' }}>
                        <div style={{ fontSize: 20, fontWeight: 900, color: STOREFRONT_COLORS.primary }}>
                          {formatMoney(p.sellingPrice)}
                        </div>
                        <div style={{ fontSize: 13, color: '#999999', textDecoration: 'line-through', marginBottom: 12 }}>
                          {formatMoney(originalPrice)}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Button
                            icon={isWish ? <HeartFilled style={{ color: STOREFRONT_COLORS.primary }} /> : <HeartOutlined />}
                            onClick={(e) => handleToggleWishlist(p.id, e)}
                          />
                          <Button
                            icon={<EyeOutlined />}
                            onClick={() => setQuickViewProduct(p)}
                          />
                          <Button
                            type="primary"
                            icon={<ShoppingOutlined />}
                            onClick={(e) => handleAddToCart(p, 1, e)}
                            style={{
                              backgroundColor: STOREFRONT_COLORS.secondary,
                              borderColor: STOREFRONT_COLORS.secondary,
                              fontWeight: 700,
                            }}
                          >
                            Thêm giỏ
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Grid View Mode */
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: isMobile
                    ? 'repeat(2, 1fr)'
                    : viewMode === 'grid4'
                    ? 'repeat(4, 1fr)'
                    : 'repeat(3, 1fr)',
                  gap: isMobile ? 12 : 20,
                }}
              >
                {paginatedProducts.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    isWishlisted={!!wishlist[p.id]}
                    onToggleWishlist={handleToggleWishlist}
                    onAddToCart={(prod, e) => handleAddToCart(prod, 1, e)}
                    onQuickView={(prod) => setQuickViewProduct(prod)}
                  />
                ))}
              </div>
            )}

            {/* Pagination */}
            {filteredProducts.length > pageSize && (
              <div style={{ marginTop: 40, display: 'flex', justifyContent: 'center' }}>
                <Pagination
                  current={currentPage}
                  pageSize={pageSize}
                  total={filteredProducts.length}
                  onChange={(page, pSize) => {
                    setCurrentPage(page);
                    if (pSize) setPageSize(pSize);
                    window.scrollTo({ top: 300, behavior: 'smooth' });
                  }}
                  showSizeChanger
                  pageSizeOptions={['12', '24', '36']}
                />
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Mobile Filter Slide-out Drawer */}
      <Drawer
        title={
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontWeight: 800 }}>Bộ Lọc Nông Sản</span>
            <Button size="small" type="link" onClick={handleResetFilters} style={{ color: STOREFRONT_COLORS.primary }}>
              Đặt lại
            </Button>
          </div>
        }
        placement="left"
        onClose={() => setMobileFilterOpen(false)}
        open={mobileFilterOpen}
        width={320}
      >
        {FilterSidebarContent}
        <div style={{ marginTop: 24 }}>
          <Button
            type="primary"
            block
            size="large"
            onClick={() => setMobileFilterOpen(false)}
            style={{
              backgroundColor: STOREFRONT_COLORS.primary,
              borderColor: STOREFRONT_COLORS.primary,
              borderRadius: 8,
              fontWeight: 700,
            }}
          >
            Xem {filteredProducts.length} sản phẩm
          </Button>
        </div>
      </Drawer>

      {/* Quick View Modal */}
      <QuickViewModal
        product={quickViewProduct}
        open={!!quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={(prod, qty, e) => handleAddToCart(prod, qty, e)}
      />
    </div>
  );
};

export default ShopPage;
