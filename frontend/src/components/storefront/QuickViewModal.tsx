import React, { useState } from 'react';
import { Modal, InputNumber } from 'antd';
import { ShoppingCartOutlined, HeartOutlined, HeartFilled } from '@ant-design/icons';
import type { ProductDto } from '../../features/products/types';
import { StarRating } from './StarRating';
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
  const [quantity, setQuantity] = useState<number>(1);

  if (!product) return null;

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
      destroyOnClose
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
            backgroundColor: STOREFRONT_COLORS.bgLight,
            borderRadius: 8,
            padding: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: `1px solid ${STOREFRONT_COLORS.borderLight}`,
          }}
        >
          <img
            src={
              product.imageUrl ||
              'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=500&q=80'
            }
            alt={product.name}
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
              fontSize: 11,
              fontWeight: 700,
              color: STOREFRONT_COLORS.secondary,
              textTransform: 'uppercase',
              marginBottom: 4,
            }}
          >
            {product.categoryName || 'Organic Food'}
          </div>

          <h2
            style={{
              fontSize: 18,
              fontWeight: 800,
              color: STOREFRONT_COLORS.textDark,
              marginBottom: 8,
            }}
          >
            {product.name}
          </h2>

          <div style={{ marginBottom: 10 }}>
            <StarRating count={5} size={13} showText />
          </div>

          <div
            style={{
              fontSize: 20,
              fontWeight: 800,
              color: STOREFRONT_COLORS.primary,
              marginBottom: 12,
            }}
          >
            {formatMoney(product.sellingPrice)}
          </div>

          <p
            style={{
              fontSize: 12.5,
              color: STOREFRONT_COLORS.textMuted,
              lineHeight: 1.6,
              marginBottom: 14,
            }}
          >
            {product.description ||
              'Sản phẩm nông sản và thực phẩm tươi sạch đạt tiêu chuẩn Organic, thu hoạch trực tiếp từ trang trại.'}
          </p>

          <div
            style={{
              fontSize: 12,
              color: STOREFRONT_COLORS.textMuted,
              lineHeight: 1.8,
              marginBottom: 18,
            }}
          >
            Mã SKU: <strong style={{ color: STOREFRONT_COLORS.textDark }}>{product.sku}</strong>
            <br />
            Đơn vị tính: <strong style={{ color: STOREFRONT_COLORS.textDark }}>{product.unit || 'Kg'}</strong>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 'auto' }}>
            <InputNumber
              min={1}
              max={99}
              value={quantity}
              onChange={(val) => setQuantity(val || 1)}
              style={{ width: 75, borderRadius: 20 }}
            />
            <button
              onClick={(e) => {
                onAddToCart(product, quantity, e);
                handleClose();
              }}
              style={{
                flex: 1,
                backgroundColor: STOREFRONT_COLORS.primary,
                color: '#ffffff',
                border: 'none',
                borderRadius: 20,
                padding: '9px 18px',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                textTransform: 'uppercase',
                transition: 'background-color 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = STOREFRONT_COLORS.primaryDark;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = STOREFRONT_COLORS.primary;
              }}
            >
              <ShoppingCartOutlined /> Thêm Vào Giỏ
            </button>

            {onToggleWishlist && (
              <button
                onClick={() => onToggleWishlist(product.id)}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: '50%',
                  border: '1px solid #e2e8f0',
                  backgroundColor: isWishlisted ? '#fee2e2' : '#ffffff',
                  color: isWishlisted ? STOREFRONT_COLORS.primary : STOREFRONT_COLORS.textDark,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: 15,
                }}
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
