import React, { useState } from 'react';
import { ArrowRightOutlined } from '@ant-design/icons';
import { STOREFRONT_FONTS } from './tokens';

export interface PromoBannerProps {
  tagline: string;
  titlePrefix: string;
  serifSuffix: string;
  priceText?: string;
  buttonText?: string;
  bgColor: string;
  image: string;
  onClick?: () => void;
  style?: React.CSSProperties;
}

export const PromoBanner: React.FC<PromoBannerProps> = ({
  tagline,
  titlePrefix,
  serifSuffix,
  priceText,
  buttonText = 'SHOP NOW',
  bgColor,
  image,
  onClick,
  style,
}) => {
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
        backgroundColor: bgColor,
        borderRadius: 14,
        padding: '36px 32px',
        color: '#ffffff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'relative',
        overflow: 'hidden',
        cursor: 'pointer',
        boxShadow: isHovered
          ? '0 16px 36px rgba(0, 0, 0, 0.15)'
          : '0 4px 12px rgba(0, 0, 0, 0.05)',
        transition: 'all 0.3s ease',
        transform: isHovered ? 'translateY(-3px)' : 'translateY(0)',
        ...style,
      }}
    >
      {/* Left text */}
      <div style={{ maxWidth: '62%', zIndex: 2 }}>
        <div
          style={{
            fontSize: 12,
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            opacity: 0.9,
            marginBottom: 8,
          }}
        >
          {tagline}
        </div>

        <h3
          style={{
            fontSize: 'clamp(22px, 2.5vw, 30px)',
            fontWeight: 900,
            color: '#ffffff',
            lineHeight: 1.15,
            margin: '0 0 10px 0',
          }}
        >
          {titlePrefix}{' '}
          <span
            style={{
              fontFamily: STOREFRONT_FONTS.sans,
              fontWeight: 600,
              opacity: 0.95,
            }}
          >
            {serifSuffix}
          </span>
        </h3>

        {priceText && (
          <div style={{ fontSize: 13, opacity: 0.92, marginBottom: 20, fontWeight: 500 }}>
            {priceText}
          </div>
        )}

        <button
          style={{
            backgroundColor: '#ffffff',
            color: bgColor,
            border: 'none',
            borderRadius: 20,
            padding: '8px 18px',
            fontSize: 11,
            fontWeight: 800,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            boxShadow: '0 4px 10px rgba(0, 0, 0, 0.1)',
            cursor: 'pointer',
          }}
        >
          {buttonText} <ArrowRightOutlined style={{ fontSize: 10 }} />
        </button>
      </div>

      {/* Right round product plate */}
      <div
        style={{
          width: 'clamp(110px, 14vw, 160px)',
          height: 'clamp(110px, 14vw, 160px)',
          borderRadius: '50%',
          overflow: 'hidden',
          boxShadow: '0 10px 24px rgba(0, 0, 0, 0.2)',
          border: '4px solid rgba(255, 255, 255, 0.25)',
          flexShrink: 0,
        }}
      >
        <img
          src={image}
          alt={titlePrefix}
          loading="lazy"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transition: 'transform 0.4s ease',
            transform: isHovered ? 'scale(1.1)' : 'scale(1)',
          }}
        />
      </div>
    </div>
  );
};
