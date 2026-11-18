import React, { useState, useMemo } from 'react';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { Link } from 'react-router-dom';
import { Breadcrumb, Input, Button, Grid, Empty } from 'antd';
import {
  SearchOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
  ArrowRightOutlined,
  FireOutlined,
  MailOutlined,
} from '@ant-design/icons';
import { BLOG_POSTS } from '../data/blogsData';
import { BlogCard } from '../../../components/storefront/BlogCard';
import { STOREFRONT_COLORS } from '../../../components/storefront/tokens';
import { useTheme } from '../../../context/ThemeContext';

const { useBreakpoint } = Grid;

export const BlogListPage: React.FC = () => {
  useDocumentTitle('Cẩm Nang Sống Khỏe & Kiến Thức Hữu Cơ');
  const { isDark } = useTheme();
  const screens = useBreakpoint();
  const isMobile = screens.md === false;

  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Tất cả');

  const categories = ['Tất cả', 'Mẹo Bảo Quản', 'Món Ngon Sống Khỏe', 'Kiến Thức Hữu Cơ'];

  const filteredPosts = useMemo(() => {
    return BLOG_POSTS.filter((post) => {
      if (selectedCategory !== 'Tất cả' && post.category !== selectedCategory) {
        return false;
      }
      if (
        searchKeyword.trim() &&
        !post.title.toLowerCase().includes(searchKeyword.toLowerCase()) &&
        !post.excerpt.toLowerCase().includes(searchKeyword.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [selectedCategory, searchKeyword]);

  const featuredPost = BLOG_POSTS[0];
  const recentPosts = BLOG_POSTS.slice(0, 3);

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
              { title: <span style={{ color: isDark ? '#94a3b8' : '#666666' }}>Cẩm nang sống khỏe</span> },
            ]}
          />
          <div style={{ marginTop: 16 }}>
            <span style={{ fontSize: 13, fontWeight: 800, color: STOREFRONT_COLORS.secondary, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Blog & Cẩm Nang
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
              Cẩm Nang Nông Sản & <span style={{ fontStyle: 'italic', color: STOREFRONT_COLORS.primary }}>Sống Khỏe Hữu Cơ</span>
            </h1>
            <p style={{ color: isDark ? '#94a3b8' : '#666666', fontSize: 15, maxWidth: 650, margin: 0 }}>
              Chia sẻ bí quyết dinh dưỡng, mẹo vặt nhà bếp, công thức món ngon thuần thực vật và kiến thức canh tác chuẩn VietGAP.
            </p>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1320, margin: '40px auto 0', padding: '0 24px' }}>
        {/* 2. Top Controls: Category Pills & Search Bar */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            marginBottom: 36,
          }}
        >
          {/* Category Filter Pills */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  style={{
                    backgroundColor: isSelected ? STOREFRONT_COLORS.primary : isDark ? '#1e293b' : '#ffffff',
                    color: isSelected ? '#ffffff' : isDark ? '#cbd5e1' : '#444444',
                    border: `1px solid ${isSelected ? STOREFRONT_COLORS.primary : isDark ? '#334155' : '#ece7dd'}`,
                    padding: '8px 18px',
                    borderRadius: 20,
                    fontSize: 13.5,
                    fontWeight: isSelected ? 700 : 500,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Search Input */}
          <div style={{ width: isMobile ? '100%' : 300 }}>
            <Input
              prefix={<SearchOutlined style={{ color: '#999999' }} />}
              placeholder="Tìm bài viết, mẹo vặt..."
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              allowClear
              style={{ height: 40, borderRadius: 20 }}
            />
          </div>
        </div>

        {/* 3. Featured Hero Article (Shown when no search keyword) */}
        {!searchKeyword && selectedCategory === 'Tất cả' && featuredPost && (
          <div
            style={{
              backgroundColor: isDark ? '#1e293b' : '#ffffff',
              borderRadius: 16,
              overflow: 'hidden',
              border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
              boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
              display: 'grid',
              gridTemplateColumns: isMobile ? '1fr' : '1.2fr 1fr',
              marginBottom: 48,
            }}
          >
            <div style={{ height: isMobile ? 240 : 380, overflow: 'hidden' }}>
              <Link to={`/blogs/${featuredPost.id}`}>
                <img
                  src={featuredPost.image}
                  alt={featuredPost.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </Link>
            </div>
            <div style={{ padding: isMobile ? '24px 20px' : '36px 36px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <span
                  style={{
                    backgroundColor: STOREFRONT_COLORS.secondary,
                    color: '#ffffff',
                    fontSize: 11,
                    fontWeight: 800,
                    padding: '3px 10px',
                    borderRadius: 4,
                    textTransform: 'uppercase',
                  }}
                >
                  {featuredPost.category}
                </span>
                <span style={{ fontSize: 12, color: isDark ? '#94a3b8' : '#777777', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <CalendarOutlined /> {featuredPost.date}
                </span>
                <span style={{ fontSize: 12, color: isDark ? '#94a3b8' : '#777777', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <ClockCircleOutlined /> {featuredPost.readTime}
                </span>
              </div>

              <h2
                style={{
                  fontFamily: "'Playfair Display', Georgia, serif",
                  fontSize: isMobile ? 20 : 26,
                  fontWeight: 900,
                  margin: '0 0 12px',
                  lineHeight: 1.3,
                }}
              >
                <Link to={`/blogs/${featuredPost.id}`} style={{ color: isDark ? '#ffffff' : '#222222', textDecoration: 'none' }}>
                  {featuredPost.title}
                </Link>
              </h2>

              <p style={{ color: isDark ? '#cbd5e1' : '#666666', fontSize: 14, lineHeight: 1.6, marginBottom: 20 }}>
                {featuredPost.excerpt}
              </p>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <img
                    src={featuredPost.authorAvatar}
                    alt={featuredPost.author}
                    style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }}
                  />
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: isDark ? '#ffffff' : '#222222' }}>
                      {featuredPost.author}
                    </div>
                    <div style={{ fontSize: 11, color: isDark ? '#94a3b8' : '#888888' }}>
                      {featuredPost.authorRole}
                    </div>
                  </div>
                </div>

                <Link to={`/blogs/${featuredPost.id}`}>
                  <Button
                    type="primary"
                    icon={<ArrowRightOutlined />}
                    style={{
                      backgroundColor: STOREFRONT_COLORS.primary,
                      borderColor: STOREFRONT_COLORS.primary,
                      borderRadius: 20,
                      fontWeight: 700,
                    }}
                  >
                    Đọc bài viết
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* 4. Main 2-Column: Article Grid + Sidebar */}
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 320px', gap: 36 }}>
          {/* Left: Article Grid */}
          <div>
            {filteredPosts.length === 0 ? (
              <div
                style={{
                  backgroundColor: isDark ? '#1e293b' : '#ffffff',
                  borderRadius: 16,
                  padding: '60px 24px',
                  textAlign: 'center',
                  border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
                }}
              >
                <Empty description="Không tìm thấy bài viết nào phù hợp" />
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)',
                  gap: 24,
                }}
              >
                {filteredPosts.map((post) => (
                  <BlogCard
                    key={post.id}
                    id={post.id}
                    title={post.title}
                    date={post.date}
                    author={post.author}
                    excerpt={post.excerpt}
                    image={post.image}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Right: Sidebar Widgets */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
            {/* Widget 1: Recent Popular Posts */}
            <div
              style={{
                backgroundColor: isDark ? '#1e293b' : '#ffffff',
                borderRadius: 14,
                padding: '24px 20px',
                border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                <FireOutlined style={{ fontSize: 18, color: STOREFRONT_COLORS.primary }} />
                <h3 style={{ fontSize: 15, fontWeight: 800, margin: 0, color: isDark ? '#ffffff' : '#222222', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Bài Viết Đọc Nhiều
                </h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {recentPosts.map((post) => (
                  <Link
                    key={post.id}
                    to={`/blogs/${post.id}`}
                    style={{
                      display: 'flex',
                      gap: 12,
                      alignItems: 'center',
                      textDecoration: 'none',
                    }}
                  >
                    <img
                      src={post.image}
                      alt={post.title}
                      style={{ width: 68, height: 68, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                    />
                    <div>
                      <div style={{ fontSize: 11, color: STOREFRONT_COLORS.secondary, fontWeight: 700, marginBottom: 2 }}>
                        {post.category}
                      </div>
                      <h4
                        style={{
                          fontSize: 13,
                          fontWeight: 700,
                          color: isDark ? '#cbd5e1' : '#222222',
                          margin: 0,
                          lineHeight: 1.35,
                          overflow: 'hidden',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                        }}
                      >
                        {post.title}
                      </h4>
                      <div style={{ fontSize: 11, color: isDark ? '#94a3b8' : '#888888', marginTop: 4 }}>
                        {post.date}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Widget 2: Newsletter Box */}
            <div
              style={{
                background: 'linear-gradient(135deg, #6ca027 0%, #4d7518 100%)',
                borderRadius: 14,
                padding: '24px 20px',
                color: '#ffffff',
                textAlign: 'center',
              }}
            >
              <MailOutlined style={{ fontSize: 32, marginBottom: 10, color: '#ffdd78' }} />
              <h3 style={{ fontSize: 17, fontWeight: 900, color: '#ffffff', margin: '0 0 6px' }}>
                Đăng Ký Nhận Bản Tin
              </h3>
              <p style={{ fontSize: 12.5, opacity: 0.9, lineHeight: 1.5, margin: '0 0 16px' }}>
                Nhận công thức món chay, lịch thu hoạch rau theo mùa và ưu đãi 10% mỗi tuần.
              </p>
              <Input
                placeholder="Nhập email của bạn..."
                style={{ borderRadius: 20, height: 38, marginBottom: 10 }}
              />
              <Button
                block
                style={{
                  backgroundColor: '#ffffff',
                  color: '#4d7518',
                  fontWeight: 800,
                  borderRadius: 20,
                  height: 38,
                }}
              >
                ĐĂNG KÝ NGAY
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BlogListPage;
