import React from 'react';
import { ArrowRightOutlined } from '@ant-design/icons';
import { useTheme } from '../../context/ThemeContext';
import { STOREFRONT_COLORS, STOREFRONT_FONTS } from './tokens';

export interface SectionHeaderProps {
  titlePrefix: string;
  serifSuffix: string;
  subtitle?: string;
  align?: 'left' | 'center';
  actionText?: string;
  onActionClick?: () => void;
  extraBadge?: React.ReactNode;
  style?: React.CSSProperties;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  titlePrefix,
  serifSuffix,
  subtitle,
  align = 'center',
  actionText,
  onActionClick,
  extraBadge,
  style,
}) => {
  const { isDark } = useTheme();

  const isLeft = align === 'left';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: isLeft ? 'row' : 'column',
        alignItems: isLeft ? 'flex-end' : 'center',
        justifyContent: isLeft ? 'space-between' : 'center',
        textAlign: isLeft ? 'left' : 'center',
        flexWrap: 'wrap',
        gap: 16,
        marginBottom: 36,
        ...style,
      }}
    >
      <div>
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <h2
            style={{
              fontSize: 'clamp(26px, 3.2vw, 36px)',
              fontWeight: 800,
              color: isDark ? '#ffffff' : STOREFRONT_COLORS.textDark,
              margin: 0,
              letterSpacing: '-0.02em',
              lineHeight: 1.2,
            }}
          >
            {titlePrefix}{' '}
            <span
              style={{
                fontFamily: STOREFRONT_FONTS.serif,
                fontWeight: 400,
                fontStyle: 'italic',
                textDecoration: 'underline',
                textDecorationColor: STOREFRONT_COLORS.primary,
                textUnderlineOffset: '6px',
                textDecorationThickness: '2px',
              }}
            >
              {serifSuffix}
            </span>
          </h2>
          {extraBadge}
        </div>

        {subtitle && (
          <p
            style={{
              fontSize: 14,
              color: isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted,
              margin: '8px 0 0 0',
              fontWeight: 400,
            }}
          >
            {subtitle}
          </p>
        )}
      </div>

      {actionText && (
        <button
          onClick={onActionClick}
          style={{
            backgroundColor: STOREFRONT_COLORS.primary,
            color: '#ffffff',
            border: 'none',
            borderRadius: 20,
            padding: '8px 20px',
            fontSize: 12,
            fontWeight: 800,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            transition: 'all 0.2s ease',
            boxShadow: '0 2px 8px rgba(203, 75, 39, 0.25)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = STOREFRONT_COLORS.primaryDark;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = STOREFRONT_COLORS.primary;
          }}
        >
          {actionText} <ArrowRightOutlined style={{ fontSize: 12 }} />
        </button>
      )}
    </div>
  );
};
