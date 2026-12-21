import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightOutlined } from '@ant-design/icons';
import { useTheme } from '../../context/ThemeContext';
import { STOREFRONT_COLORS } from './tokens';

export interface BlogCardProps {
  id?: number;
  title: string;
  date: string;
  author: string;
  excerpt: string;
  image: string;
  onReadMore?: () => void;
  style?: React.CSSProperties;
}

export const BlogCard: React.FC<BlogCardProps> = ({
  id,
  title,
  date,
  author,
  excerpt,
  image,
  onReadMore,
  style,
}) => {
  const { isDark } = useTheme();
  const [isHovered, setIsHovered] = useState(false);

  const destination = id ? `/blogs/${id}` : '/blogs';

  return (
    <article
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        backgroundColor: isDark ? STOREFRONT_COLORS.darkCardBg : '#ffffff',
        border: `1px solid ${isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight}`,
        borderRadius: 12,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        transition: 'all 0.25s ease',
        transform: isHovered ? 'translateY(-4px)' : 'translateY(0)',
        boxShadow: isHovered
          ? '0 12px 24px rgba(0, 0, 0, 0.08)'
          : '0 2px 6px rgba(0, 0, 0, 0.02)',
        ...style,
      }}
    >
      {/* Blog Image */}
      <div
        style={{
          width: '100%',
          height: 190,
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <Link to={destination} style={{ display: 'block', width: '100%', height: '100%' }}>
          <img
            src={image}
            alt={title}
          loading="lazy"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transition: 'transform 0.4s ease',
              transform: isHovered ? 'scale(1.08)' : 'scale(1)',
            }}
          />
        </Link>
        {/* Date Tag */}
        <div
          style={{
            position: 'absolute',
            bottom: 12,
            left: 12,
            backgroundColor: STOREFRONT_COLORS.primary,
            color: '#ffffff',
            fontSize: 10,
            fontWeight: 800,
            padding: '4px 8px',
            borderRadius: 4,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            pointerEvents: 'none',
          }}
        >
          {date}
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: '18px 18px 20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: STOREFRONT_COLORS.secondary,
            textTransform: 'uppercase',
            marginBottom: 6,
          }}
        >
          {author}
        </div>

        <h3
          style={{
            fontSize: 15,
            fontWeight: 800,
            color: isDark ? '#ffffff' : STOREFRONT_COLORS.textDark,
            margin: '0 0 10px 0',
            lineHeight: 1.35,
          }}
        >
          <Link
            to={destination}
            style={{
              color: 'inherit',
              textDecoration: 'none',
              transition: 'color 0.2s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = STOREFRONT_COLORS.primary)}
            onMouseLeave={(e) =>
              (e.currentTarget.style.color = isDark ? '#ffffff' : STOREFRONT_COLORS.textDark)
            }
          >
            {title}
          </Link>
        </h3>

        <p
          style={{
            fontSize: 13,
            color: isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted,
            lineHeight: 1.55,
            margin: '0 0 16px 0',
            flex: 1,
          }}
        >
          {excerpt}
        </p>

        {onReadMore ? (
          <button
            onClick={onReadMore}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              color: STOREFRONT_COLORS.primary,
              fontSize: 12,
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              alignSelf: 'flex-start',
            }}
          >
            READ MORE <ArrowRightOutlined style={{ fontSize: 11 }} />
          </button>
        ) : (
          <Link
            to={destination}
            style={{
              color: STOREFRONT_COLORS.primary,
              fontSize: 12,
              fontWeight: 800,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              alignSelf: 'flex-start',
            }}
          >
            READ MORE <ArrowRightOutlined style={{ fontSize: 11 }} />
          </Link>
        )}
      </div>
    </article>
  );
};
