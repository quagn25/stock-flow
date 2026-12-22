import React, { useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { STOREFRONT_COLORS } from './tokens';

export interface CategoryCardProps {
  name: string;
  itemCountText: string;
  icon: React.ReactNode;
  tintBg?: string;
  onClick?: () => void;
  style?: React.CSSProperties;
}

export const CategoryCard: React.FC<CategoryCardProps> = ({
  name,
  itemCountText,
  icon,
  tintBg,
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
      className="sf-card-interactive"
      style={{
        backgroundColor: isDark ? '#0f172a' : '#ffffff',
        border: `1px solid ${isHovered ? STOREFRONT_COLORS.primary : isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight}`,
        borderRadius: 12,
        padding: '14px 10px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-start',
        cursor: 'pointer',
        textAlign: 'center',
        gap: 8,
        ...style,
      }}
    >
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: 12,
          backgroundColor: isDark ? 'rgba(34, 197, 94, 0.14)' : (tintBg || '#f0fdf4'),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: isHovered ? 'scale(1.06)' : 'scale(1)',
          transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {icon}
      </div>

      <div>
        <div
          style={{
            fontSize: 13.5,
            fontWeight: 700,
            color: isDark ? '#f8fafc' : STOREFRONT_COLORS.textDark,
            lineHeight: 1.3,
          }}
        >
          {name}
        </div>
        <div
          style={{
            fontSize: 11.5,
            fontWeight: 600,
            color: isDark ? '#4ade80' : STOREFRONT_COLORS.primaryDark,
            marginTop: 2,
          }}
        >
          {itemCountText}
        </div>
      </div>
    </div>
  );
};
