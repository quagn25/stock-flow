import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { message } from 'antd';
import {
  HeartOutlined,
  HeartFilled,
  EyeOutlined,
  ShoppingOutlined,
} from '@ant-design/icons';
import { useTheme } from '../../context/ThemeContext';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { toggleWishlist } from '../../features/wishlist/wishlistSlice';
import type { ProductDto } from '../../features/products/types';
import { StarRating } from './StarRating';
import { STOREFRONT_COLORS } from './tokens';

export interface ProductCardProps {
  product: ProductDto;
  variant?: 'standard' | 'deal';
  discountPercent?: number;
  isWishlisted?: boolean;
  onToggleWishlist?: (id: number, e?: React.MouseEvent) => void;
  onAddToCart?: (product: ProductDto, e?: React.MouseEvent) => void;
  onQuickView?: (product: ProductDto) => void;
  soldCount?: number;
  totalStock?: number;
  rating?: number;
  style?: React.CSSProperties;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  variant = 'standard',
  discountPercent = 0,
  isWishlisted: isWishlistedProp,
  onToggleWishlist,
  onAddToCart,
  onQuickView,
  soldCount,
  totalStock,
  rating,
  style,
}) => {
  const { isDark } = useTheme();
  const dispatch = useAppDispatch();
  const [isHovered, setIsHovered] = useState(false);

  const reduxWishlisted = useAppSelector((state) =>
    state.wishlist?.items.some((item) => item.id === product.id)
  );
  const isWishlisted = isWishlistedProp !== undefined ? isWishlistedProp : Boolean(reduxWishlisted);

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onToggleWishlist) {
      onToggleWishlist(product.id, e);
    } else {
      dispatch(toggleWishlist(product));
      if (!isWishlisted) {
        message.success(`Đã thêm "${product.name}" vào danh sách yêu thích`);
      } else {
        message.info(`Đã bỏ "${product.name}" khỏi danh sách yêu thích`);
      }
    }
  };

  const formatMoney = (val: number) => {
    return new Intl.NumberFormat('vi-VN').format(val) + ' ₫';
  };

  const hasDiscount = discountPercent > 0;
  const originalPrice = hasDiscount ? product.sellingPrice * (1 + discountPercent / 100) : 0;
  const isDeal = variant === 'deal';

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        backgroundColor: isDark ? STOREFRONT_COLORS.darkCardBg : '#ffffff',
        border: `1px solid ${isHovered ? STOREFRONT_COLORS.primary : isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight}`,
        borderRadius: 8,
        padding: isDeal ? '16px 14px 18px' : '12px 12px 16px',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        transition: 'border-color 0.2s ease, transform 0.2s ease',
        transform: isHovered ? 'translateY(-2px)' : 'translateY(0)',
        ...style,
      }}
    >
      {/* Discount Badge (only when a real discount is provided) */}
      {hasDiscount && (
        <div
          style={{
            position: 'absolute',
            top: 12,
            right: isDeal ? 'auto' : 12,
            left: isDeal ? 12 : 'auto',
            backgroundColor: STOREFRONT_COLORS.primary,
            color: '#ffffff',
            fontSize: 11,
            fontWeight: 700,
            padding: '2px 7px',
            borderRadius: 4,
            zIndex: 2,
          }}
        >
          -{discountPercent}%
        </div>
      )}

      {/* Product Image Area */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          paddingTop: '90%',
          marginBottom: 14,
          overflow: 'hidden',
          borderRadius: 8,
          backgroundColor: isDark ? '#0f172a' : '#f8f9fa',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Link
          to={`/products/${product.id}`}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            display: 'block',
            zIndex: 1,
          }}
          aria-label={product.name}
        >
          <img
            src={
              product.imageUrl ||
              'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=500&q=80'
            }
            alt={product.name}
            loading="lazy"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transition: 'transform 0.3s ease',
              transform: isHovered ? 'scale(1.04)' : 'scale(1)',
            }}
          />
        </Link>

        {/* Action Buttons: Deal Variant (Vertical Right Edge) */}
        {isDeal ? (
          <div
            style={{
              position: 'absolute',
              right: 8,
              top: 8,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              zIndex: 3,
              opacity: isHovered ? 1 : 0.85,
              transform: isHovered ? 'translateX(0)' : 'translateX(6px)',
              transition: 'all 0.25s ease',
            }}
          >
            <button
              type="button"
              onClick={handleToggleWishlist}
              style={actionBtnStyle(isWishlisted)}
              title="Yêu thích"
              aria-label="Yêu thích"
            >
              {isWishlisted ? (
                <HeartFilled style={{ color: '#ef4444' }} />
              ) : (
                <HeartOutlined />
              )}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickView?.(product);
              }}
              style={actionBtnStyle(false)}
              title="Xem nhanh"
              aria-label="Xem nhanh"
            >
              <EyeOutlined />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAddToCart?.(product, e);
              }}
              style={actionBtnStyle(false, true)}
              title="Thêm vào giỏ"
              aria-label="Thêm vào giỏ"
            >
              <ShoppingOutlined />
            </button>
          </div>
        ) : (
          /* Action Buttons: Standard Variant (Hover Centered Row) */
          <div
            style={{
              position: 'absolute',
              bottom: 12,
              left: '50%',
              transform: isHovered
                ? 'translateX(-50%) translateY(0)'
                : 'translateX(-50%) translateY(12px)',
              opacity: isHovered ? 1 : 0,
              display: 'flex',
              gap: 8,
              transition: 'all 0.25s ease',
              zIndex: 3,
            }}
          >
            <button
              type="button"
              onClick={handleToggleWishlist}
              style={actionBtnStyle(isWishlisted)}
              title="Yêu thích"
              aria-label="Yêu thích"
            >
              {isWishlisted ? (
                <HeartFilled style={{ color: '#ef4444' }} />
              ) : (
                <HeartOutlined />
              )}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAddToCart?.(product, e);
              }}
              style={actionBtnStyle(false, true)}
              title="Thêm vào giỏ"
              aria-label="Thêm vào giỏ"
            >
              <ShoppingOutlined />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickView?.(product);
              }}
              style={actionBtnStyle(false)}
              title="Xem nhanh"
              aria-label="Xem nhanh"
            >
              <EyeOutlined />
            </button>
          </div>
        )}
      </div>

      {/* Meta: Category & Title */}
      <div style={{ textAlign: isDeal ? 'left' : 'center', flex: 1 }}>
        <div
          style={{
            fontSize: 12,
            color: STOREFRONT_COLORS.secondary,
            fontWeight: 600,
            marginBottom: 4,
          }}
        >
          {product.categoryName || 'Thực phẩm & Tiện lợi'}
        </div>

        <h4
          style={{
            fontSize: 14,
            fontWeight: 700,
            color: isDark ? '#ffffff' : STOREFRONT_COLORS.textDark,
            margin: '0 0 8px 0',
            lineHeight: 1.35,
            minHeight: 38,
            overflow: 'hidden',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
          }}
        >
          <Link
            to={`/products/${product.id}`}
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
            {product.name}
          </Link>
        </h4>

        {/* Rating (only when a real rating is provided) */}
        {rating !== undefined && rating > 0 && (
          <div style={{ marginBottom: 8, display: 'flex', justifyContent: isDeal ? 'flex-start' : 'center' }}>
            <StarRating count={Math.round(rating)} size={12} />
          </div>
        )}

        {/* Pricing */}
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: isDeal ? 'flex-start' : 'center',
            gap: 8,
            marginBottom: isDeal ? 12 : 0,
          }}
        >
          <span
            style={{
              fontSize: 15,
              fontWeight: 700,
              fontVariantNumeric: 'tabular-nums',
              color: isDeal ? STOREFRONT_COLORS.primary : isDark ? '#f1f5f9' : STOREFRONT_COLORS.textDark,
            }}
          >
            {formatMoney(product.sellingPrice)}
          </span>
          {hasDiscount && (
            <span
              style={{
                fontSize: 12,
                fontVariantNumeric: 'tabular-nums',
                color: STOREFRONT_COLORS.textMuted,
                textDecoration: 'line-through',
              }}
            >
              {formatMoney(originalPrice)}
            </span>
          )}
        </div>

        {/* Deal Progress Bar (only when real stock counts are provided) */}
        {isDeal && soldCount !== undefined && totalStock !== undefined && totalStock > 0 && (
          <div style={{ marginTop: 8 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 11,
                color: STOREFRONT_COLORS.textMuted,
                marginBottom: 4,
                fontWeight: 600,
              }}
            >
              <span>Đã bán: {soldCount}</span>
              <span>Còn lại: {Math.max(0, totalStock - soldCount)}</span>
            </div>
            <div
              style={{
                width: '100%',
                height: 6,
                borderRadius: 4,
                backgroundColor: isDark ? '#334155' : '#eee8e0',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${Math.min(100, (soldCount / totalStock) * 100)}%`,
                  height: '100%',
                  backgroundColor: STOREFRONT_COLORS.primary,
                  borderRadius: 4,
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Reusable action button styling
function actionBtnStyle(isActive: boolean, isPrimaryAction = false): React.CSSProperties {
  return {
    width: 34,
    height: 34,
    borderRadius: '50%',
    backgroundColor: isPrimaryAction
      ? STOREFRONT_COLORS.secondary
      : isActive
      ? '#fee2e2'
      : '#ffffff',
    color: isPrimaryAction
      ? '#ffffff'
      : isActive
      ? STOREFRONT_COLORS.primary
      : STOREFRONT_COLORS.textDark,
    border: '1px solid #e2e8f0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 14,
    cursor: 'pointer',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.12)',
    transition: 'all 0.2s ease',
  };
}
