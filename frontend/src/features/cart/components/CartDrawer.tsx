import React, { useState } from 'react';
import { Drawer, Button, Typography, InputNumber, Empty, message, Input, Space, Tag, Divider } from 'antd';
import {
  ShoppingCartOutlined,
  DeleteOutlined,
  ArrowRightOutlined,
  GiftOutlined,
  CloseCircleOutlined,
  CheckCircleOutlined,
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
import { useValidateCouponMutation } from '../../coupons/couponApi';

const { Text } = Typography;

export const CartDrawer: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { items, isDrawerOpen, appliedCoupon } = useAppSelector((state) => state.cart);
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const { isDark } = useTheme();

  const [couponInput, setCouponInput] = useState('');
  const [validateCoupon, { isLoading: isValidatingCoupon }] = useValidateCouponMutation();

  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const subTotal = items.reduce((sum, item) => sum + item.sellingPrice * item.quantity, 0);

  // Tính lại chiết khấu voucher thực tế theo subTotal hiện tại
  let currentDiscount = 0;
  if (appliedCoupon && subTotal > 0) {
    if (appliedCoupon.discountType === 1) {
      // Percentage
      currentDiscount = Math.round(subTotal * (appliedCoupon.discountValue / 100));
      // Nếu có maxDiscount
      if (appliedCoupon.discountAmount && currentDiscount > appliedCoupon.discountAmount) {
        currentDiscount = appliedCoupon.discountAmount;
      }
    } else {
      // Fixed amount
      currentDiscount = Math.min(appliedCoupon.discountAmount, subTotal);
    }
  }

  const finalTotal = Math.max(0, subTotal - currentDiscount);

  const handleClose = () => {
    dispatch(setCartDrawerOpen(false));
  };

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) {
      message.warning('Vui lòng nhập mã ưu đãi.');
      return;
    }

    try {
      const res = await validateCoupon({
        code: couponInput.trim(),
        orderAmount: subTotal,
      }).unwrap();

      if (res.isValid) {
        dispatch(
          applyCoupon({
            code: res.code,
            description: res.description,
            discountType: res.discountType,
            discountValue: res.discountValue,
            discountAmount: res.discountAmount,
          })
        );
        message.success({
          content: `Đã áp dụng mã ${res.code}: Giảm ${res.discountAmount.toLocaleString('vi-VN')} ₫`,
          icon: <CheckCircleOutlined style={{ color: '#0D9468' }} />,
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
          <ShoppingCartOutlined style={{ color: '#0D9468', fontSize: '20px' }} />
          <span>Giỏ hàng của bạn ({totalQuantity} món)</span>
        </div>
      }
      placement="right"
      width={450}
      onClose={handleClose}
      open={isDrawerOpen}
      footer={
        items.length > 0 && (
          <div style={{ padding: '8px 4px' }}>
            {/* Tóm tắt thanh toán */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <Text type="secondary">Tạm tính:</Text>
                <Text strong>{subTotal.toLocaleString('vi-VN')} ₫</Text>
              </div>

              {appliedCoupon && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0D9468' }}>
                  <Text style={{ color: '#0D9468' }}>
                    Ưu đãi ({appliedCoupon.code}):
                  </Text>
                  <Text strong style={{ color: '#0D9468' }}>
                    -{currentDiscount.toLocaleString('vi-VN')} ₫
                  </Text>
                </div>
              )}

              <Divider style={{ margin: '8px 0' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text strong style={{ fontSize: '15px' }}>Tổng thanh toán:</Text>
                <Text strong style={{ fontSize: '20px', color: '#0D9468' }}>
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
                height: '48px',
                borderRadius: '12px',
                backgroundColor: '#0D9468',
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
          <Button type="primary" onClick={handleClose} style={{ borderRadius: '8px', backgroundColor: '#0D9468' }}>
            Mua sắm ngay
          </Button>
        </Empty>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Danh sách món */}
          {items.map((item) => (
            <div
              key={item.productId}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px',
                borderRadius: '10px',
                background: isDark ? '#1a1a1a' : '#f9fafb',
                border: isDark ? '1px solid #303030' : '1px solid #f0f0f0',
              }}
            >
              {/* Product icon */}
              <div
                style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '8px',
                  background: isDark ? '#262626' : '#e6f4ea',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#0D9468',
                  fontSize: '22px',
                  flexShrink: 0,
                }}
              >
                🛒
              </div>

              {/* Info */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <Text strong ellipsis style={{ fontSize: '14px', display: 'block' }}>
                  {item.name}
                </Text>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
                  <Text type="secondary" style={{ fontSize: '11px' }}>
                    SKU: {item.sku}
                  </Text>
                  {item.categoryName && (
                    <Text type="secondary" style={{ fontSize: '11px' }}>
                      • {item.categoryName}
                    </Text>
                  )}
                </div>
                <Text strong style={{ color: '#0D9468', fontSize: '14px', marginTop: '4px', display: 'block' }}>
                  {item.sellingPrice.toLocaleString('vi-VN')} ₫
                </Text>
              </div>

              {/* Quantity controller & Delete */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
                <Button
                  type="text"
                  danger
                  size="small"
                  icon={<DeleteOutlined />}
                  onClick={() => dispatch(removeFromCart(item.productId))}
                />
                <InputNumber
                  min={1}
                  max={999}
                  size="small"
                  value={item.quantity}
                  onChange={(val) => {
                    if (val) {
                      dispatch(updateQuantity({ productId: item.productId, quantity: val }));
                    }
                  }}
                  style={{ width: '64px', borderRadius: '6px' }}
                />
              </div>
            </div>
          ))}

          {/* Ô nhập mã giảm giá Voucher */}
          <div
            style={{
              padding: '12px',
              borderRadius: '10px',
              background: isDark ? '#141414' : '#f0fdf4',
              border: isDark ? '1px dashed #303030' : '1px dashed #86efac',
              marginTop: '4px',
            }}
          >
            {appliedCoupon ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Space>
                  <GiftOutlined style={{ color: '#0D9468', fontSize: '18px' }} />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Tag color="green" style={{ fontWeight: 600, fontSize: '12px', margin: 0 }}>
                        {appliedCoupon.code}
                      </Tag>
                      <Text strong style={{ color: '#0D9468', fontSize: '13px' }}>
                        -{currentDiscount.toLocaleString('vi-VN')} ₫
                      </Text>
                    </div>
                    {appliedCoupon.description && (
                      <Text type="secondary" style={{ fontSize: '11px', display: 'block' }}>
                        {appliedCoupon.description}
                      </Text>
                    )}
                  </div>
                </Space>
                <Button
                  type="text"
                  danger
                  size="small"
                  icon={<CloseCircleOutlined />}
                  onClick={() => {
                    dispatch(removeCoupon());
                    message.info('Đã gỡ mã giảm giá.');
                  }}
                  title="Gỡ mã giảm giá"
                />
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                  <GiftOutlined style={{ color: '#0D9468' }} />
                  <Text strong style={{ fontSize: '13px' }}>Mã khuyến mãi / Voucher</Text>
                </div>
                <Space.Compact orientation="horizontal" style={{ width: '100%' }}>
                  <Input
                    placeholder="Nhập mã ưu đãi (VD: VEGIST10)"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    onPressEnter={handleApplyCoupon}
                    style={{ textTransform: 'uppercase' }}
                  />
                  <Button
                    type="primary"
                    onClick={handleApplyCoupon}
                    loading={isValidatingCoupon}
                    style={{ backgroundColor: '#0D9468' }}
                  >
                    Áp dụng
                  </Button>
                </Space.Compact>
              </div>
            )}
          </div>
        </div>
      )}
    </Drawer>
  );
};

export default CartDrawer;
