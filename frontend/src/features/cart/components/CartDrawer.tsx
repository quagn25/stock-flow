import React, { useState } from 'react';
import { App, Drawer, Button, Typography, InputNumber, Empty, message, Input, Space, Tag, Divider } from 'antd';
import {
  ShoppingCartOutlined,
  DeleteOutlined,
  ArrowRightOutlined,
  GiftOutlined,
  CloseCircleOutlined,
  CheckCircleOutlined,
  MinusOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import {
  setCartDrawerOpen,
  setCheckoutOpen,
  updateQuantity,
  removeFromCart,
  applyCoupon,
  removeCoupon,
} from '../cartSlice';
import { useTheme } from '../../../context/ThemeContext';
import { useValidateCouponMutation, useGetAvailableCouponsQuery } from '../../coupons/couponApi';
import { useGetProductsQuery } from '../../products/productApi';

const { Text } = Typography;

export const CartDrawer: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { items, isDrawerOpen, appliedCoupon } = useAppSelector((state) => state.cart);
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const { isDark } = useTheme();
  const { modal } = App.useApp();

  const [couponInput, setCouponInput] = useState('');
  const [validateCoupon, { isLoading: isValidatingCoupon }] = useValidateCouponMutation();
  const { data: availableCoupons = [] } = useGetAvailableCouponsQuery(undefined, {
    skip: !isDrawerOpen,
  });
  const { data: activeProducts = [] } = useGetProductsQuery({ isActive: true }, {
    skip: !isDrawerOpen,
  });

  const getAvailableStock = (productId: number): number | undefined => {
    const product = activeProducts.find((p) => p.id === productId);
    if (!product) return undefined;
    if (product.availableQuantity !== undefined) return product.availableQuantity;
    if (product.isInStock === false) return 0;
    return undefined;
  };

  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const subTotal = items.reduce((sum, item) => sum + item.sellingPrice * item.quantity, 0);

  let currentDiscount = 0;
  let couponBelowMin = false;
  if (appliedCoupon && subTotal > 0) {
    if (appliedCoupon.minOrderAmount && subTotal < appliedCoupon.minOrderAmount) {
      couponBelowMin = true;
      currentDiscount = 0;
    } else if (appliedCoupon.discountType === 1) {
      currentDiscount = Math.round(subTotal * (appliedCoupon.discountValue / 100));
      if (appliedCoupon.maxDiscountAmount && appliedCoupon.maxDiscountAmount > 0 && currentDiscount > appliedCoupon.maxDiscountAmount) {
        currentDiscount = appliedCoupon.maxDiscountAmount;
      }
    } else {
      currentDiscount = Math.min(appliedCoupon.discountValue || appliedCoupon.discountAmount, subTotal);
    }
  }

  const finalTotal = Math.max(0, subTotal - currentDiscount);

  const handleClose = () => {
    dispatch(setCartDrawerOpen(false));
  };

  const confirmRemoveItem = (productId: number, name: string) => {
    modal.confirm({
      title: 'Xóa sản phẩm khỏi giỏ hàng?',
      content: `Bạn có chắc muốn xóa "${name}" khỏi giỏ hàng?`,
      okText: 'Xóa',
      okButtonProps: { danger: true },
      cancelText: 'Hủy',
      centered: true,
      onOk: () => dispatch(removeFromCart(productId)),
    });
  };

  const handleApplyCoupon = async (overrideCode?: string) => {
    const codeToApply = (overrideCode ?? couponInput).trim().toUpperCase();
    if (!codeToApply) {
      message.warning('Vui lòng nhập mã ưu đãi.');
      return;
    }

    try {
      const res = await validateCoupon({
        code: codeToApply,
        orderAmount: subTotal,
      }).unwrap();

      if (res.isValid) {
        const matchedMeta = availableCoupons.find((c) => c.code.toUpperCase() === res.code.toUpperCase());
        dispatch(
          applyCoupon({
            code: res.code,
            description: res.description,
            discountType: res.discountType,
            discountValue: res.discountValue,
            discountAmount: res.discountAmount,
            maxDiscountAmount: matchedMeta?.maxDiscountAmount,
            minOrderAmount: matchedMeta?.minOrderAmount,
          })
        );
        message.success({
          content: `Đã áp dụng mã ${res.code}: Giảm ${res.discountAmount.toLocaleString('vi-VN')} ₫`,
          icon: <CheckCircleOutlined style={{ color: '#15803d' }} />,
        });
        setCouponInput('');
      } else {
        message.error(res.errorMessage || 'Mã giảm giá không hợp lệ.');
      }
    } catch {
      message.error('Không thể kiểm tra mã giảm giá lúc này.');
    }
  };

  const handleProceedCheckout = () => {
    dispatch(setCartDrawerOpen(false));
    if (!isAuthenticated) {
      message.info('Vui lòng đăng nhập tài khoản để tiến hành đặt hàng.');
      navigate('/login', { state: { from: location, reason: 'checkout' } });
      return;
    }
    dispatch(setCheckoutOpen(true));
  };

  return (
    <Drawer
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ShoppingCartOutlined style={{ color: '#15803d', fontSize: '20px' }} />
          <span>Giỏ hàng của bạn ({totalQuantity} món)</span>
        </div>
      }
      placement="right"
      width="min(450px, 100vw)"
      onClose={handleClose}
      open={isDrawerOpen}
      footer={
        items.length > 0 && (
          <div style={{ padding: '8px 4px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <Text type="secondary">Tạm tính:</Text>
                <Text strong style={{ fontVariantNumeric: 'tabular-nums' }}>{subTotal.toLocaleString('vi-VN')} ₫</Text>
              </div>

              {appliedCoupon && !couponBelowMin && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#15803d' }}>
                  <Text style={{ color: '#15803d' }}>
                    Ưu đãi ({appliedCoupon.code}):
                  </Text>
                  <Text strong style={{ color: '#15803d', fontVariantNumeric: 'tabular-nums' }}>
                    -{currentDiscount.toLocaleString('vi-VN')} ₫
                  </Text>
                </div>
              )}

              <Divider style={{ margin: '8px 0' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text strong style={{ fontSize: '15px' }}>Tổng thanh toán:</Text>
                <Text strong style={{ fontSize: '20px', color: '#15803d', fontVariantNumeric: 'tabular-nums' }}>
                  {finalTotal.toLocaleString('vi-VN')} ₫
                </Text>
              </div>
            </div>

            <Button
              type="primary"
              size="large"
              block
              icon={<ArrowRightOutlined />}
              onClick={handleProceedCheckout}
              style={{
                height: '46px',
                borderRadius: '10px',
                backgroundColor: '#15803d',
                fontSize: '15px',
                fontWeight: 600,
              }}
            >
              Tiến hành Đặt hàng
            </Button>
          </div>
        )
      }
    >
      {items.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="Giỏ hàng đang trống"
          style={{ marginTop: '60px' }}
        >
          <Button type="primary" onClick={handleClose} style={{ borderRadius: '8px', backgroundColor: '#15803d' }}>
            Mua sắm ngay
          </Button>
        </Empty>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {items.map((item) => {
            const stock = getAvailableStock(item.productId);
            return (
            <div
              key={item.productId}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '10px 12px',
                borderRadius: '10px',
                background: isDark ? '#1e293b' : '#f8fafc',
                border: isDark ? '1px solid #334155' : '1px solid #e2e8f0',
              }}
            >
              <img
                src={item.imageUrl || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=200&q=80'}
                alt={item.name}
                loading="lazy"
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 8,
                  objectFit: 'cover',
                  flexShrink: 0,
                  backgroundColor: isDark ? '#0f172a' : '#e2e8f0',
                }}
              />

              <div style={{ flex: 1, minWidth: 0 }}>
                <Text strong ellipsis style={{ fontSize: '14px', display: 'block' }}>
                  {item.name}
                </Text>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                  <Text type="secondary" style={{ fontSize: '11px' }}>
                    SKU: {item.sku}
                  </Text>
                  {item.categoryName && (
                    <Text type="secondary" style={{ fontSize: '11px' }}>
                      · {item.categoryName}
                    </Text>
                  )}
                </div>
                <Text strong style={{ color: '#15803d', fontSize: '13.5px', marginTop: '4px', display: 'block', fontVariantNumeric: 'tabular-nums' }}>
                  {item.sellingPrice.toLocaleString('vi-VN')} ₫
                </Text>
                {stock !== undefined && (stock <= 0 || item.quantity >= stock) && (
                  <Text type={stock <= 0 ? 'danger' : 'warning'} style={{ fontSize: '11px', display: 'block' }}>
                    {stock <= 0 ? 'Tạm hết hàng' : `Còn ${stock} sản phẩm trong kho`}
                  </Text>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
                <Button
                  type="text"
                  danger
                  size="small"
                  aria-label={`Xóa ${item.name}`}
                  icon={<DeleteOutlined />}
                  onClick={() => confirmRemoveItem(item.productId, item.name)}
                />
                <Space.Compact size="small">
                  <Button
                    size="small"
                    aria-label={`Giảm số lượng ${item.name}`}
                    icon={<MinusOutlined style={{ fontSize: '10px' }} />}
                    onClick={() => {
                      if (item.quantity <= 1) {
                        confirmRemoveItem(item.productId, item.name);
                      } else {
                        dispatch(updateQuantity({ productId: item.productId, quantity: item.quantity - 1 }));
                      }
                    }}
                    style={{ width: '26px', padding: 0 }}
                  />
                  <InputNumber
                    min={1}
                    max={999}
                    size="small"
                    controls={false}
                    aria-label={`Số lượng ${item.name}`}
                    value={item.quantity}
                    onChange={(val) => {
                      if (!val || val <= 0) return;
                      if (stock !== undefined && val > stock) {
                        message.error(
                          stock <= 0
                            ? `Sản phẩm "${item.name}" tạm hết hàng`
                            : `Chỉ còn ${stock} sản phẩm trong kho`
                        );
                        if (stock > 0) {
                          dispatch(updateQuantity({ productId: item.productId, quantity: stock }));
                        }
                        return;
                      }
                      dispatch(updateQuantity({ productId: item.productId, quantity: val }));
                    }}
                    style={{ width: '40px', textAlign: 'center' }}
                  />
                  <Button
                    size="small"
                    aria-label={`Tăng số lượng ${item.name}`}
                    icon={<PlusOutlined style={{ fontSize: '10px' }} />}
                    disabled={item.quantity >= 999}
                    onClick={() => {
                      if (stock !== undefined && item.quantity >= stock) {
                        message.error(
                          stock <= 0
                            ? `Sản phẩm "${item.name}" tạm hết hàng`
                            : `Chỉ còn ${stock} sản phẩm trong kho`
                        );
                        return;
                      }
                      dispatch(updateQuantity({ productId: item.productId, quantity: Math.min(999, item.quantity + 1) }));
                    }}
                    style={{ width: '26px', padding: 0 }}
                  />
                </Space.Compact>
              </div>
            </div>
            );
          })}

          {/* Voucher section */}
          <div
            style={{
              padding: '12px',
              borderRadius: '10px',
              background: isDark ? 'rgba(22, 163, 74, 0.12)' : '#f0fdf4',
              border: isDark ? '1px dashed #166534' : '1px dashed #86efac',
              marginTop: '4px',
            }}
          >
            {appliedCoupon ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <Space>
                  <GiftOutlined style={{ color: '#15803d', fontSize: '18px' }} />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <Tag color={couponBelowMin ? 'warning' : 'green'} style={{ fontWeight: 600, fontSize: '12px', margin: 0 }}>
                        {appliedCoupon.code}
                      </Tag>
                      {couponBelowMin ? (
                        <Text type="warning" style={{ fontSize: '12px' }}>
                          Cần đơn từ {(appliedCoupon.minOrderAmount ?? 0).toLocaleString('vi-VN')} ₫
                        </Text>
                      ) : (
                        <Text strong style={{ color: '#15803d', fontSize: '13px', fontVariantNumeric: 'tabular-nums' }}>
                          -{currentDiscount.toLocaleString('vi-VN')} ₫
                        </Text>
                      )}
                    </div>
                    {appliedCoupon.description && (
                      <Text type="secondary" style={{ fontSize: '11px', display: 'block', marginTop: 2 }}>
                        {appliedCoupon.description}
                      </Text>
                    )}
                  </div>
                </Space>
                <Button
                  type="text"
                  danger
                  size="small"
                  aria-label="Gỡ mã giảm giá"
                  icon={<CloseCircleOutlined />}
                  onClick={() => {
                    dispatch(removeCoupon());
                    message.info('Đã gỡ mã giảm giá.');
                  }}
                />
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                  <GiftOutlined style={{ color: '#15803d' }} />
                  <Text strong style={{ fontSize: '13px' }}>Mã khuyến mãi / Voucher</Text>
                </div>
                <Space.Compact orientation="horizontal" style={{ width: '100%' }}>
                  <Input
                    placeholder="Nhập mã ưu đãi (VD: CHAO2026)"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    onPressEnter={() => handleApplyCoupon()}
                    style={{ textTransform: 'uppercase' }}
                  />
                  <Button
                    type="primary"
                    onClick={() => handleApplyCoupon()}
                    loading={isValidatingCoupon}
                    style={{ backgroundColor: '#15803d' }}
                  >
                    Áp dụng
                  </Button>
                </Space.Compact>

                {availableCoupons.length > 0 && (
                  <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {availableCoupons.map((c) => {
                      const minOrder = c.minOrderAmount ?? 0;
                      const eligible = subTotal >= minOrder;
                      const remaining = Math.max(0, minOrder - subTotal);
                      const benefit =
                        c.discountType === 1
                          ? `-${c.discountValue}%`
                          : `-${c.discountValue.toLocaleString('vi-VN')}₫`;

                      return (
                        <Tag
                          key={c.code}
                          color={eligible ? 'green' : 'default'}
                          onClick={() => {
                            if (eligible) {
                              handleApplyCoupon(c.code);
                            } else {
                              message.info(`Mua thêm ${remaining.toLocaleString('vi-VN')}₫ để dùng mã ${c.code}.`);
                            }
                          }}
                          style={{
                            cursor: 'pointer',
                            margin: 0,
                            padding: '2px 8px',
                            borderRadius: 6,
                            fontSize: 11.5,
                            borderStyle: 'dashed',
                            opacity: eligible ? 1 : 0.72,
                          }}
                          title={c.description}
                        >
                          <strong>{c.code}</strong> {benefit}
                          {!eligible && ` · Thêm ${remaining.toLocaleString('vi-VN')}₫`}
                        </Tag>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </Drawer>
  );
};

export default CartDrawer;
