import React from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Breadcrumb, Tag, Button, Empty } from 'antd';
import { ArrowLeftOutlined, CalendarOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { BLOG_POSTS } from '../data/blogsData';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { useTheme } from '../../../context/ThemeContext';
import { STOREFRONT_COLORS, STOREFRONT_FONTS } from '../../../components/storefront/tokens';

export const BlogDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const post = BLOG_POSTS.find((p) => p.id === Number(id));
  useDocumentTitle(post ? post.title : 'Bài viết không tồn tại');

  const surfaceBg = isDark ? STOREFRONT_COLORS.darkCardBg : '#ffffff';
  const borderCol = isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight;
  const textMain = isDark ? '#f8fafc' : STOREFRONT_COLORS.textDark;
  const textMuted = isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted;

  if (!post) {
    return (
      <div style={{ padding: '64px 24px', textAlign: 'center' }}>
        <Empty description="Không tìm thấy bài viết">
          <Button type="primary" onClick={() => navigate('/blogs')} style={{ backgroundColor: STOREFRONT_COLORS.primary }}>
            Quay lại Cẩm nang
          </Button>
        </Empty>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: isDark ? STOREFRONT_COLORS.darkBg : STOREFRONT_COLORS.bgLight, fontFamily: STOREFRONT_FONTS.sans, paddingBottom: 60 }}>
      <div style={{ backgroundColor: surfaceBg, borderBottom: `1px solid ${borderCol}`, padding: '16px 24px' }}>
        <div style={{ maxWidth: 820, margin: '0 auto' }}>
          <Breadcrumb
            separator=">"
            items={[
              { title: <Link to="/" style={{ color: STOREFRONT_COLORS.primary, fontWeight: 600 }}>Trang chủ</Link> },
              { title: <Link to="/blogs" style={{ color: STOREFRONT_COLORS.primary, fontWeight: 600 }}>Cẩm nang</Link> },
              { title: <span style={{ color: textMain, fontWeight: 600 }}>{post.category}</span> },
            ]}
          />
        </div>
      </div>

      <article style={{ maxWidth: 820, margin: '32px auto 0', padding: '0 24px' }}>
        <div style={{ backgroundColor: surfaceBg, borderRadius: 14, border: `1px solid ${borderCol}`, overflow: 'hidden' }}>
          <img
            src={post.image}
            alt={post.title}
            loading="eager"
            style={{ width: '100%', maxHeight: 380, objectFit: 'cover', display: 'block' }}
          />
          <div style={{ padding: 'clamp(20px, 4vw, 36px)' }}>
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14, fontSize: 13, color: textMuted }}>
              <Tag color="green" style={{ margin: 0 }}>{post.category}</Tag>
              <span><CalendarOutlined style={{ marginRight: 5 }} />{post.date}</span>
              <span><ClockCircleOutlined style={{ marginRight: 5 }} />{post.readTime}</span>
            </div>

            <h1 style={{ fontSize: 'clamp(22px, 3vw, 30px)', fontWeight: 800, color: textMain, margin: '0 0 14px', lineHeight: 1.3 }}>
              {post.title}
            </h1>

            <p style={{ fontSize: 16, fontWeight: 500, color: textMuted, lineHeight: 1.65, margin: '0 0 22px' }}>
              {post.excerpt}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 15, color: textMain, lineHeight: 1.75 }}>
              {post.content.map((para, idx) => (
                <p key={idx} style={{ margin: 0 }}>{para}</p>
              ))}
            </div>

            <div style={{ marginTop: 28, paddingTop: 20, borderTop: `1px solid ${borderCol}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/blogs')}>
                Quay lại Cẩm nang
              </Button>
              <Link to="/shop">
                <Button type="primary" style={{ backgroundColor: STOREFRONT_COLORS.primary, borderColor: STOREFRONT_COLORS.primary }}>
                  Mua sắm ngay
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
};

export default BlogDetailPage;
