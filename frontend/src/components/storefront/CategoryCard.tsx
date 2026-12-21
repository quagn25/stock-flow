import React, { useState } from 'react';
import { ArrowRightOutlined } from '@ant-design/icons';
import { useTheme } from '../../context/ThemeContext';
import { STOREFRONT_COLORS } from './tokens';

export interface CategoryCardProps {
  name: string;
  itemCountText: string;
  icon: React.ReactNode;
  onClick?: () => void;
  style?: React.CSSProperties;
}

export const CategoryCard: React.FC<CategoryCardProps> = ({
  name,
  itemCountText,
  icon,
  onClick,
  style,
}) => {
  const { isDark } = useTheme();
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        backgroundColor: isDark ? STOREFRONT_COLORS.darkCardBg : STOREFRONT_COLORS.cardBgIvory,
        border: `1px solid ${isHovered ? STOREFRONT_COLORS.primary : isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderIvory}`,
        borderRadius: 14,
        padding: '28px 16px 20px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        cursor: 'pointer',
        position: 'relative',
        transition: 'all 0.25s ease',
        transform: isHovered ? 'translateY(-4px)' : 'translateY(0)',
        boxShadow: isHovered
          ? '0 12px 24px rgba(0, 0, 0, 0.08)'
          : '0 2px 6px rgba(0, 0, 0, 0.02)',
        ...style,
      }}
    >
      {/* Icon with subtle scale on hover */}
      <div
        style={{
          marginBottom: 16,
          transform: isHovered ? 'scale(1.08)' : 'scale(1)',
          transition: 'transform 0.25s ease',
        }}
      >
        {icon}
      </div>

      {/* Red count tag */}
      <div
        style={{
          fontSize: 12,
          fontWeight: 700,
          color: STOREFRONT_COLORS.primary,
          marginBottom: 4,
        }}
      >
        {itemCountText}
      </div>

      {/* Category Name */}
      <div
        style={{
          fontSize: 15,
          fontWeight: 800,
          color: isDark ? '#ffffff' : STOREFRONT_COLORS.textDark,
          textAlign: 'center',
          marginBottom: 18,
        }}
      >
        {name}
      </div>

      {/* Bottom Circular Arrow */}
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: '50%',
          backgroundColor: isHovered
            ? STOREFRONT_COLORS.primary
            : isDark
            ? '#334155'
            : '#ffffff',
          color: isHovered ? '#ffffff' : isDark ? '#cbd5e1' : STOREFRONT_COLORS.textDark,
          border: isHovered ? 'none' : isDark ? '1px solid #475569' : '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 12,
          transition: 'all 0.2s ease',
        }}
      >
        <ArrowRightOutlined />
      </div>
    </div>
  );
};
