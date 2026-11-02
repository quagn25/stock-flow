import React from 'react';
import { Drawer, Button, Typography, InputNumber, Empty, message } from 'antd';
import { ShoppingCartOutlined, DeleteOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { setCartDrawerOpen, setCheckoutOpen, updateQuantity, removeFromCart } from '../cartSlice';
import { useTheme } from '../../../context/ThemeContext';

const { Text } = Typography;

export const CartDrawer: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { items, isDrawerOpen } = useAppSelector((state) => state.cart);
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const { isDark } = useTheme();

  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce((sum, item) => sum + item.sellingPrice * item.quantity, 0);

  const handleClose = () => {
    dispatch(setCartDrawerOpen(false));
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
      width={440}
      onClose={handleClose}
      open={isDrawerOpen}
      footer={
        items.length > 0 && (
          <div style={{ padding: '12px 4px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <Text strong style={{ fontSize: '15px' }}>Tổng thanh toán:</Text>
              <Text strong style={{ fontSize: '20px', color: '#0D9468' }}>
                {totalPrice.toLocaleString('vi-VN')} ₫
              </Text>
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
              {/* Product icon / avatar */}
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
        </div>
      )}
    </Drawer>
  );
};

export default CartDrawer;
