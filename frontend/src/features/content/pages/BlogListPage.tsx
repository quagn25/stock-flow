import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumb, Input, Tag, Card, Empty } from 'antd';
import { SearchOutlined, CalendarOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { BLOG_POSTS } from '../data/blogsData';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { useTheme } from '../../../context/ThemeContext';
import { STOREFRONT_COLORS, STOREFRONT_FONTS } from '../../../components/storefront/tokens';

export const BlogListPage: React.FC = () => {
  useDocumentTitle('Cẩm Nang Mua Sắm - StockFlow');
  const { isDark } = useTheme();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Tất cả');

  const categories = useMemo(
    () => ['Tất cả', ...Array.from(new Set(BLOG_POSTS.map((p) => p.category)))],
    []
  );

  const filteredPosts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return BLOG_POSTS.filter((p) => {
      const matchCat = selectedCategory === 'Tất cả' || p.category === selectedCategory;
      const matchQ =
        !q || p.title.toLowerCase().includes(q) || p.excerpt.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [searchTerm, selectedCategory]);

  const surfaceBg = isDark ? STOREFRONT_COLORS.darkCardBg : '#ffffff';
  const borderCol = isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight;
  const textMain = isDark ? '#f8fafc' : STOREFRONT_COLORS.textDark;
  const textMuted = isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted;

  return (
    <div style={{ minHeight: '100vh', backgroundColor: isDark ? STOREFRONT_COLORS.darkBg : STOREFRONT_COLORS.bgLight, fontFamily: STOREFRONT_FONTS.sans, paddingBottom: 60 }}>
      <div style={{ backgroundColor: surfaceBg, borderBottom: `1px solid ${borderCol}`, padding: '16px 24px' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <Breadcrumb
            separator=">"
            items={[
              { title: <Link to="/" style={{ color: STOREFRONT_COLORS.primary, fontWeight: 600 }}>Trang chủ</Link> },
              { title: <span style={{ fontWeight: 700, color: textMain }}>Cẩm nang mua sắm</span> },
            ]}
          />
        </div>
      </div>

      <div style={{ maxWidth: 1200, margin: '32px auto 0', padding: '0 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
          <div>
            <h1 style={{ fontSize: 'clamp(24px, 3vw, 32px)', fontWeight: 800, color: textMain, margin: '0 0 6px', letterSpacing: '-0.02em' }}>
              Cẩm nang <span style={{ color: STOREFRONT_COLORS.primary }}>mua sắm &amp; bảo quản</span>
            </h1>
            <p style={{ margin: 0, fontSize: 14, color: textMuted }}>
              Mẹo bảo quản thực phẩm, hiểu hạn sử dụng FEFO và lên kế hoạch đi chợ gọn gàng.
            </p>
          </div>
          <Input
            placeholder="Tìm bài viết..."
            prefix={<SearchOutlined style={{ color: textMuted }} />}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: '100%', maxWidth: 280 }}
            allowClear
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 24 }}>
          {categories.map((cat) => (
            <Tag
              key={cat}
              color={selectedCategory === cat ? 'green' : 'default'}
              onClick={() => setSelectedCategory(cat)}
              style={{ cursor: 'pointer', padding: '4px 12px', borderRadius: 999, fontSize: 13 }}
            >
              {cat}
            </Tag>
          ))}
        </div>

        {filteredPosts.length === 0 ? (
          <Empty description="Không tìm thấy bài viết phù hợp" />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
            {filteredPosts.map((post) => (
              <Link key={post.id} to={`/blogs/${post.id}`} style={{ textDecoration: 'none' }}>
                <Card
                  hoverable
                  style={{ height: '100%', borderRadius: 12, overflow: 'hidden', borderColor: borderCol, backgroundColor: surfaceBg }}
                  styles={{ body: { padding: 18, display: 'flex', flexDirection: 'column', gap: 8 } }}
                  cover={
                    <img
                      src={post.image}
                      alt={post.title}
                      loading="lazy"
                      style={{ height: 180, width: '100%', objectFit: 'cover' }}
                    />
                  }
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12, color: textMuted }}>
                    <Tag color="green" style={{ margin: 0 }}>{post.category}</Tag>
                    <span><CalendarOutlined style={{ marginRight: 4 }} />{post.date}</span>
                  </div>
                  <h2 style={{ fontSize: 16, fontWeight: 700, color: textMain, margin: 0, lineHeight: 1.4 }}>
                    {post.title}
                  </h2>
                  <p style={{ fontSize: 13.5, color: textMuted, margin: 0, lineHeight: 1.55 }}>
                    {post.excerpt}
                  </p>
                  <div style={{ fontSize: 13, fontWeight: 600, color: STOREFRONT_COLORS.primary, marginTop: 4 }}>
                    Đọc tiếp <ArrowRightOutlined style={{ fontSize: 11 }} />
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default BlogListPage;
