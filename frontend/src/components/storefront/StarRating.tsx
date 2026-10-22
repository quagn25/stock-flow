import React from 'react';
import { StarFilled } from '@ant-design/icons';
import { STOREFRONT_COLORS } from './tokens';

export interface StarRatingProps {
  count?: number;
  max?: number;
  size?: number;
  color?: string;
  showText?: boolean;
}

export const StarRating: React.FC<StarRatingProps> = ({
  count = 5,
  max = 5,
  size = 13,
  color = STOREFRONT_COLORS.yellow,
  showText = false,
}) => {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
      {Array.from({ length: max }).map((_, idx) => (
        <StarFilled
          key={idx}
          style={{
            fontSize: size,
            color: idx < count ? color : '#e2e8f0',
          }}
        />
      ))}
      {showText && (
        <span style={{ fontSize: 11, color: STOREFRONT_COLORS.textMuted, marginLeft: 4 }}>
          ({count.toFixed(1)})
        </span>
      )}
    </div>
  );
};
