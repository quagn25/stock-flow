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
      className="storefront-product-card"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        padding: isDeal ? '16px 14px 18px' : '12px 12px 16px',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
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
            backgroundColor: STOREFRONT_COLORS.primaryDark,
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
          aspectRatio: '1 / 1',
          marginBottom: 14,
          overflow: 'hidden',
          borderRadius: 8,
          backgroundColor: isDark ? '#0f172a' : '#f8f9fa',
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
              display: 'block',
              objectFit: 'cover',
              padding: 0,
              transition: 'transform 380ms cubic-bezier(0.16, 1, 0.3, 1)',
              transform: isHovered ? 'scale(1.06)' : 'scale(1)',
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
          /* Action Buttons: Standard Variant (Wishlist + QuickView; bottom button handles Add to Cart) */
          <div
            style={{
              position: 'absolute',
              top: 8,
              right: 8,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              zIndex: 3,
              opacity: isHovered || isWishlisted ? 1 : 0.85,
              transition: 'opacity 180ms ease',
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
          </div>
        )}
      </div>

      {/* Meta: Category, Title, Price & Always-Visible Add-to-Cart */}
      <div style={{ textAlign: 'left', flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div
          style={{
            fontSize: 11.5,
            color: isDark ? '#4ade80' : STOREFRONT_COLORS.primaryDark,
            fontWeight: 600,
            marginBottom: 4,
          }}
        >
          {product.categoryName || 'Thực phẩm & Tiện lợi'}
        </div>

        <h4
          style={{
            fontSize: 13.5,
            fontWeight: 600,
            color: isDark ? '#f8fafc' : STOREFRONT_COLORS.textDark,
            margin: '0 0 8px 0',
            lineHeight: 1.4,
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
              transition: 'color 0.18s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = isDark ? '#4ade80' : STOREFRONT_COLORS.primaryDark)}
            onMouseLeave={(e) =>
              (e.currentTarget.style.color = isDark ? '#f8fafc' : STOREFRONT_COLORS.textDark)
            }
          >
            {product.name}
          </Link>
        </h4>

        {/* Rating (only when a real rating is provided) */}
        {rating !== undefined && rating > 0 && (
          <div style={{ marginBottom: 6, display: 'flex', justifyContent: 'flex-start' }}>
            <StarRating count={Math.round(rating)} size={12} />
          </div>
        )}

        {/* Pricing (Vibrant Leaf Green) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'flex-start',
            gap: 8,
            marginTop: 'auto',
            marginBottom: 10,
          }}
        >
          <span
            style={{
              fontSize: 16,
              fontWeight: 800,
              fontVariantNumeric: 'tabular-nums',
              color: isDark ? '#4ade80' : STOREFRONT_COLORS.primaryDark,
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
          <div style={{ marginBottom: 10 }}>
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
                backgroundColor: isDark ? '#334155' : '#dcfce7',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${Math.min(100, (soldCount / totalStock) * 100)}%`,
                  height: '100%',
                  backgroundColor: STOREFRONT_COLORS.primaryDark,
                  borderRadius: 4,
                }}
              />
            </div>
          </div>
        )}

        {/* Always-Visible Add-to-Cart Button (WinMart Style) */}
        <button
          type="button"
          className="sf-add-cart-btn"
          onClick={(e) => {
            e.stopPropagation();
            onAddToCart?.(product, e);
          }}
        >
          <ShoppingOutlined style={{ fontSize: 14 }} />
          <span>Thêm vào giỏ</span>
        </button>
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
