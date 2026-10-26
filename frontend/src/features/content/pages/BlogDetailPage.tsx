import React from 'react';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { useParams, Link } from 'react-router-dom';
import { Breadcrumb, Button, Tag, Divider, Grid, message } from 'antd';
import {
  CalendarOutlined,
  ClockCircleOutlined,
  ArrowLeftOutlined,
  CheckOutlined,
  TagOutlined,
  CopyOutlined,
} from '@ant-design/icons';
import { BLOG_POSTS } from '../data/blogsData';
import { BlogCard } from '../../../components/storefront/BlogCard';
import { STOREFRONT_COLORS } from '../../../components/storefront/tokens';
import { useTheme } from '../../../context/ThemeContext';

const { useBreakpoint } = Grid;

export const BlogDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { isDark } = useTheme();
  const screens = useBreakpoint();
  const isMobile = screens.md === false;

  const post = BLOG_POSTS.find((p) => p.id === Number(id) || p.slug === id);
  useDocumentTitle(post ? post.title : 'Bài Viết Cẩm Nang', post?.excerpt);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    message.success('Đã sao chép liên kết bài viết!');
  };

  if (!post) {
    return (
      <div style={{ maxWidth: 800, margin: '80px auto', textAlign: 'center', padding: '0 24px' }}>
        <h2 style={{ color: '#eb001b', marginBottom: 12 }}>Không tìm thấy bài viết!</h2>
        <p style={{ color: '#666666', marginBottom: 24 }}>Bài viết bạn đang tìm có thể đã bị gỡ bỏ hoặc đổi đường dẫn.</p>
        <Link to="/blogs">
          <Button type="primary" style={{ backgroundColor: STOREFRONT_COLORS.primary, borderColor: STOREFRONT_COLORS.primary }}>
            Quay lại Danh sách bài viết
          </Button>
        </Link>
      </div>
    );
  }

  // Related articles (excluding current)
  const relatedPosts = BLOG_POSTS.filter((p) => p.id !== post.id).slice(0, 3);

  return (
    <div style={{ minHeight: '100vh', backgroundColor: isDark ? '#0f172a' : '#faf8f5', paddingBottom: 80 }}>
      {/* 1. Breadcrumbs */}
      <div
        style={{
          backgroundColor: isDark ? '#090d16' : '#f4eee4',
          borderBottom: isDark ? '1px solid #1e293b' : '1px solid #ece7dd',
          padding: '16px 24px',
        }}
      >
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          <Breadcrumb
            separator=">"
            items={[
              { title: <Link to="/" style={{ color: STOREFRONT_COLORS.primary, fontWeight: 600 }}>Trang chủ</Link> },
              { title: <Link to="/blogs" style={{ color: STOREFRONT_COLORS.primary, fontWeight: 600 }}>Cẩm nang sống khỏe</Link> },
              { title: <span style={{ color: isDark ? '#94a3b8' : '#777777' }}>{post.category}</span> },
            ]}
          />
        </div>
      </div>

      {/* 2. Main Article Body */}
      <div style={{ maxWidth: 960, margin: '40px auto 0', padding: '0 24px' }}>
        <article
          style={{
            backgroundColor: isDark ? '#1e293b' : '#ffffff',
            borderRadius: 16,
            padding: isMobile ? '28px 20px' : '48px 48px',
            border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
            boxShadow: '0 4px 24px rgba(0,0,0,0.03)',
          }}
        >
          {/* Header Metadata */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
            <span
              style={{
                backgroundColor: STOREFRONT_COLORS.secondary,
                color: '#ffffff',
                fontSize: 11,
                fontWeight: 800,
                padding: '4px 12px',
                borderRadius: 4,
                textTransform: 'uppercase',
              }}
            >
              {post.category}
            </span>
            <span style={{ fontSize: 13, color: isDark ? '#94a3b8' : '#777777', display: 'flex', alignItems: 'center', gap: 4 }}>
              <CalendarOutlined /> {post.date}
            </span>
            <span style={{ fontSize: 13, color: isDark ? '#94a3b8' : '#777777', display: 'flex', alignItems: 'center', gap: 4 }}>
              <ClockCircleOutlined /> {post.readTime}
            </span>
          </div>

          {/* Article Title */}
          <h1
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: isMobile ? 24 : 34,
              fontWeight: 900,
              color: isDark ? '#ffffff' : '#222222',
              lineHeight: 1.3,
              margin: '0 0 24px',
            }}
          >
            {post.title}
          </h1>

          {/* Author Byline */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '14px 18px',
              backgroundColor: isDark ? '#0f172a' : '#faf8f5',
              borderRadius: 12,
              border: isDark ? '1px solid #334155' : '1px solid #f0ede6',
              marginBottom: 32,
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <img
                src={post.authorAvatar}
                alt={post.author}
                style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover' }}
              />
              <div>
                <div style={{ fontWeight: 800, color: isDark ? '#ffffff' : '#222222', fontSize: 14 }}>
                  {post.author}
                </div>
                <div style={{ fontSize: 12, color: isDark ? '#94a3b8' : '#777777' }}>
                  {post.authorRole}
                </div>
              </div>
            </div>

            <Button
              icon={<CopyOutlined />}
              onClick={handleCopyLink}
              size="small"
              style={{
                borderRadius: 16,
                fontWeight: 600,
                fontSize: 12,
              }}
            >
              Chia sẻ bài viết
            </Button>
          </div>

          {/* Featured Image */}
          <div style={{ borderRadius: 12, overflow: 'hidden', marginBottom: 32 }}>
            <img src={post.image} alt={post.title} style={{ width: '100%', maxHeight: 440, objectFit: 'cover' }} />
          </div>

          {/* Intro Paragraph */}
          <p
            style={{
              fontSize: 16,
              lineHeight: 1.8,
              fontWeight: 600,
              color: isDark ? '#f1f5f9' : '#333333',
              marginBottom: 28,
              fontStyle: 'italic',
              borderLeft: `4px solid ${STOREFRONT_COLORS.primary}`,
              paddingLeft: 18,
            }}
          >
            {post.content.intro}
          </p>

          {/* Main Sections */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 28, lineHeight: 1.8, fontSize: 15, color: isDark ? '#cbd5e1' : '#444444' }}>
            {post.content.sections.map((sec, idx) => (
              <section key={idx}>
                <h2
                  style={{
                    fontFamily: "'Playfair Display', Georgia, serif",
                    fontSize: 20,
                    fontWeight: 800,
                    color: isDark ? '#ffffff' : '#222222',
                    margin: '0 0 12px',
                  }}
                >
                  {sec.heading}
                </h2>
                <p style={{ margin: '0 0 14px' }}>{sec.body}</p>

                {sec.tips && sec.tips.length > 0 && (
                  <div
                    style={{
                      backgroundColor: isDark ? '#0f172a' : '#f7f4ee',
                      borderRadius: 10,
                      padding: '16px 20px',
                      border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
                      margin: '12px 0 16px',
                    }}
                  >
                    <div style={{ fontWeight: 700, color: STOREFRONT_COLORS.secondary, marginBottom: 8, fontSize: 13, textTransform: 'uppercase' }}>
                      Mẹo từ chuyên gia:
                    </div>
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {sec.tips.map((tip, tIdx) => (
                        <li key={tIdx} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5 }}>
                          <CheckOutlined style={{ color: STOREFRONT_COLORS.primary, fontSize: 12 }} />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {sec.quote && (
                  <blockquote
                    style={{
                      margin: '16px 0',
                      padding: '16px 22px',
                      backgroundColor: isDark ? '#0f172a' : '#ecfdf5',
                      borderLeft: `4px solid ${STOREFRONT_COLORS.secondary}`,
                      borderRadius: '0 8px 8px 0',
                      fontStyle: 'italic',
                      color: isDark ? '#cbd5e1' : '#065f46',
                      fontWeight: 600,
                    }}
                  >
                    "{sec.quote}"
                  </blockquote>
                )}
              </section>
            ))}

            {/* Conclusion */}
            <div
              style={{
                marginTop: 12,
                padding: '20px 24px',
                borderRadius: 12,
                backgroundColor: isDark ? '#0f172a' : '#fcfaf6',
                border: isDark ? '1px solid #334155' : '1px solid #f0ede6',
              }}
            >
              <h3 style={{ fontSize: 16, fontWeight: 800, color: STOREFRONT_COLORS.primary, margin: '0 0 8px' }}>
                Lời kết
              </h3>
              <p style={{ margin: 0, fontSize: 14 }}>{post.content.conclusion}</p>
            </div>
          </div>

          {/* Tags */}
          <div style={{ marginTop: 32, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <TagOutlined style={{ color: STOREFRONT_COLORS.secondary }} />
            <span style={{ fontSize: 13, fontWeight: 700, color: isDark ? '#cbd5e1' : '#666666' }}>Tags:</span>
            {post.tags.map((tag) => (
              <Tag key={tag} color="default" style={{ borderRadius: 12, padding: '2px 10px', fontSize: 12 }}>
                #{tag}
              </Tag>
            ))}
          </div>

          <Divider style={{ margin: '36px 0 28px' }} />

          {/* Back to Blog Button */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Link to="/blogs">
              <Button icon={<ArrowLeftOutlined />} style={{ borderRadius: 20, fontWeight: 600 }}>
                Xem tất cả bài viết
              </Button>
            </Link>
            <Link to="/shop">
              <Button type="primary" style={{ backgroundColor: STOREFRONT_COLORS.primary, borderColor: STOREFRONT_COLORS.primary, borderRadius: 20, fontWeight: 700 }}>
                Mua nông sản tươi ngay
              </Button>
            </Link>
          </div>
        </article>

        {/* 3. Related Articles Section */}
        {relatedPosts.length > 0 && (
          <div style={{ marginTop: 50 }}>
            <div style={{ marginBottom: 24 }}>
              <span style={{ fontSize: 13, fontWeight: 800, color: STOREFRONT_COLORS.secondary, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Đọc Thêm Cẩm Nang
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
                Bài Viết Cùng Chủ Đề
              </h3>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)',
                gap: 20,
              }}
            >
              {relatedPosts.map((p) => (
                <BlogCard
                  key={p.id}
                  id={p.id}
                  title={p.title}
                  date={p.date}
                  author={p.author}
                  excerpt={p.excerpt}
                  image={p.image}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BlogDetailPage;
