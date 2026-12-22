import React, { useState } from 'react';
import { Modal, InputNumber, message } from 'antd';
import { ShoppingCartOutlined, HeartOutlined, HeartFilled } from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import type { ProductDto } from '../../features/products/types';
import { useTheme } from '../../context/ThemeContext';
import { useAppSelector } from '../../store/hooks';
import { STOREFRONT_COLORS } from './tokens';

export interface QuickViewModalProps {
  product: ProductDto | null;
  open: boolean;
  onClose: () => void;
  onAddToCart: (product: ProductDto, quantity: number, e?: React.MouseEvent) => void;
  isWishlisted?: boolean;
  onToggleWishlist?: (id: number) => void;
}

export const QuickViewModal: React.FC<QuickViewModalProps> = ({
  product,
  open,
  onClose,
  onAddToCart,
  isWishlisted = false,
  onToggleWishlist,
}) => {
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const [quantity, setQuantity] = useState<number>(1);

  if (!product) return null;

  const availableStock =
    product.availableQuantity !== undefined
      ? product.availableQuantity
      : product.isInStock === false
      ? 0
      : undefined;
  const isOutOfStock = availableStock !== undefined && availableStock <= 0;

  const textMain = isDark ? '#f8fafc' : STOREFRONT_COLORS.textDark;
  const textMuted = isDark ? '#94a3b8' : STOREFRONT_COLORS.textMuted;
  const imageBg = isDark ? '#0f172a' : STOREFRONT_COLORS.bgLight;
  const borderCol = isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight;

  const formatMoney = (val: number) => {
    return new Intl.NumberFormat('vi-VN').format(val) + ' ₫';
  };

  const handleClose = () => {
    setQuantity(1);
    onClose();
  };

  return (
    <Modal
      open={open}
      onCancel={handleClose}
      footer={null}
      width={680}
      centered
      destroyOnHidden
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: 24,
          padding: '12px 4px',
        }}
      >
        {/* Left: Product Image */}
        <div
          style={{
            backgroundColor: imageBg,
            borderRadius: 10,
            padding: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: `1px solid ${borderCol}`,
          }}
        >
          <img
            src={
              product.imageUrl ||
              'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&q=80'
            }
            alt={product.name}
            loading="lazy"
            style={{
              maxHeight: 240,
              maxWidth: '100%',
              objectFit: 'contain',
            }}
          />
        </div>

        {/* Right: Details & Purchase */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              fontSize: 11.5,
              fontWeight: 700,
              color: STOREFRONT_COLORS.secondary,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              marginBottom: 4,
            }}
          >
            {product.categoryName || 'Hàng thiết yếu'}
          </div>

          <h2
            style={{
              fontSize: 19,
              fontWeight: 800,
              color: textMain,
              margin: '0 0 10px 0',
              lineHeight: 1.3,
            }}
          >
            {product.name}
          </h2>

          <div
            style={{
              fontSize: 22,
              fontWeight: 800,
              fontVariantNumeric: 'tabular-nums',
              color: STOREFRONT_COLORS.primary,
              marginBottom: 12,
            }}
          >
            {formatMoney(product.sellingPrice)}
          </div>

          <p
            style={{
              fontSize: 13,
              color: textMuted,
              lineHeight: 1.6,
              marginBottom: 14,
            }}
          >
            {product.description?.trim()
              ? product.description
              : 'Chưa có mô tả chi tiết cho sản phẩm này.'}
          </p>

          <div
            style={{
              fontSize: 12.5,
              color: textMuted,
              lineHeight: 1.8,
              marginBottom: 18,
            }}
          >
            Mã SKU: <strong style={{ color: textMain }}>{product.sku}</strong>
            <br />
            Đơn vị tính: <strong style={{ color: textMain }}>{product.unit || 'Cái'}</strong>
            <br />
            Tình trạng:{' '}
            <strong style={{ color: isOutOfStock ? '#ef4444' : STOREFRONT_COLORS.primary }}>
              {isOutOfStock
                ? 'Tạm hết hàng'
                : availableStock !== undefined
                ? `Còn ${availableStock} ${product.unit || 'sản phẩm'}`
                : 'Còn hàng'}
            </strong>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 'auto' }}>
            <InputNumber
              min={1}
              max={999}
              disabled={isOutOfStock}
              value={quantity}
              onChange={(val) => {
                if (!val || val <= 0) return;
                if (availableStock !== undefined && val > availableStock) {
                  message.error(`Chỉ còn ${availableStock} sản phẩm trong kho`);
                  setQuantity(Math.max(1, availableStock));
                  return;
                }
                setQuantity(val);
              }}
              style={{ width: 75 }}
              aria-label="Số lượng"
            />
            <button
              type="button"
              onClick={(e) => {
                if (isOutOfStock) {
                  message.error('Sản phẩm tạm hết hàng');
                  return;
                }
                if (availableStock !== undefined && quantity > availableStock) {
                  message.error(`Chỉ còn ${availableStock} sản phẩm trong kho`);
                  setQuantity(Math.max(1, availableStock));
                  return;
                }
                if (!isAuthenticated) {
                  e.stopPropagation();
                  Modal.confirm({
                    title: 'Yêu cầu đăng nhập',
                    content: 'Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng',
                    okText: 'Đăng nhập',
                    cancelText: 'Hủy',
                    centered: true,
                    onOk: () => navigate('/login', { state: { from: location } }),
                  });
                  return;
                }
                onAddToCart(product, quantity, e);
                handleClose();
              }}
              style={{
                flex: 1,
                backgroundColor: STOREFRONT_COLORS.primary,
                color: '#ffffff',
                border: 'none',
                borderRadius: 8,
                padding: '9px 18px',
                fontSize: 13,
                fontWeight: 700,
                cursor: isOutOfStock ? 'not-allowed' : 'pointer',
                opacity: isOutOfStock ? 0.6 : 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                transition: 'background-color 0.2s ease',
              }}
              onMouseEnter={(e) => {
                if (!isOutOfStock) {
                  e.currentTarget.style.backgroundColor = STOREFRONT_COLORS.primaryDark;
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = STOREFRONT_COLORS.primary;
              }}
            >
              <ShoppingCartOutlined /> {isOutOfStock ? 'Hết hàng' : 'Thêm vào giỏ'}
            </button>

            {onToggleWishlist && (
              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 8,
                  border: `1px solid ${borderCol}`,
                  backgroundColor: isWishlisted ? (isDark ? 'rgba(239,68,68,0.18)' : '#fef2f2') : 'transparent',
                  color: isWishlisted ? '#ef4444' : textMain,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: 15,
                }}
                aria-label={isWishlisted ? 'Bỏ yêu thích' : 'Thêm vào yêu thích'}
                title="Yêu thích"
              >
                {isWishlisted ? <HeartFilled /> : <HeartOutlined />}
              </button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};
