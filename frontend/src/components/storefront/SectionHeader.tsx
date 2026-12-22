import React from 'react';
import { Button } from 'antd';
import { useTheme } from '../../context/ThemeContext';
import { STOREFRONT_COLORS } from './tokens';

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  actionText?: string;
  onActionClick?: () => void;
  style?: React.CSSProperties;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  subtitle,
  actionText,
  onActionClick,
  style,
}) => {
  const { isDark } = useTheme();

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12,
        marginBottom: 16,
        ...style,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span
          style={{
            width: 4,
            height: 20,
            borderRadius: 4,
            backgroundColor: STOREFRONT_COLORS.primary,
            flexShrink: 0,
          }}
        />
        <div>
          <h2
            style={{
              fontSize: 18,
              fontWeight: 800,
              margin: 0,
              color: isDark ? '#f8fafc' : STOREFRONT_COLORS.textDark,
              lineHeight: 1.25,
            }}
          >
            {title}
          </h2>
          {subtitle && (
            <p
              style={{
                fontSize: 12.5,
                margin: '2px 0 0',
                color: isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted,
              }}
            >
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {actionText && onActionClick && (
        <Button
          type="link"
          onClick={onActionClick}
          style={{
            color: isDark ? '#4ade80' : STOREFRONT_COLORS.primaryDark,
            fontWeight: 700,
            padding: 0,
          }}
        >
          {actionText} →
        </Button>
      )}
    </div>
  );
};
