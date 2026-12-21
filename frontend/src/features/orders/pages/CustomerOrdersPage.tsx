import React, { useState } from 'react';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import {
  message,
  Card,
  Tabs,
  Tag,
  Typography,
  Space,
  Empty,
  Button,
  Spin,
} from 'antd';
import {
  ClockCircleOutlined,
  CheckCircleOutlined,
  SyncOutlined,
  CarOutlined,
  CloseCircleOutlined,
  EnvironmentOutlined,
  RedoOutlined,
  StarOutlined,
} from '@ant-design/icons';
import { useGetMyOrdersQuery, useCancelMyOrderMutation } from '../orderApi';
import { useGetProductsQuery } from '../../products/productApi';
import { useAppDispatch } from '../../../store/hooks';
import { addToCart } from '../../cart/cartSlice';
import { ConfirmAction } from '../../../components/common';
import { useTheme } from '../../../context/ThemeContext';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import type { OrderStatus, OrderDto } from '../types';
import PaymentStatusTag from '../../payments/components/PaymentStatusTag';

const { Title, Text, Paragraph } = Typography;

const normalizeOrderStatus = (status: unknown): OrderStatus => {
  if (status === 1 || status === '1' || status === 'Pending') return 'Pending';
  if (status === 2 || status === '2' || status === 'Confirmed') return 'Confirmed';
  if (status === 3 || status === '3' || status === 'Processing') return 'Processing';
  if (status === 4 || status === '4' || status === 'Shipped') return 'Shipped';
  if (status === 5 || status === '5' || status === 'Completed') return 'Completed';
  if (status === 6 || status === '6' || status === 'Cancelled') return 'Cancelled';
  return status as OrderStatus;
};

const statusConfig: Record<
  OrderStatus,
  { label: string; color: string; icon: React.ReactNode }
> = {
  Pending: { label: 'Chờ xác nhận', color: 'orange', icon: <ClockCircleOutlined /> },
  Confirmed: { label: 'Đã xác nhận', color: 'blue', icon: <CheckCircleOutlined /> },
  Processing: { label: 'Đang đóng gói', color: 'cyan', icon: <SyncOutlined spin /> },
  Shipped: { label: 'Đang giao hàng', color: 'purple', icon: <CarOutlined /> },
  Completed: { label: 'Giao thành công', color: 'green', icon: <CheckCircleOutlined /> },
  Cancelled: { label: 'Đã hủy', color: 'red', icon: <CloseCircleOutlined /> },
};

export const CustomerOrdersPage: React.FC = () => {
  useDocumentTitle('Đơn Hàng Của Tôi');
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [activeStatus, setActiveStatus] = useState<string>('ALL');

  const { data, isLoading } = useGetMyOrdersQuery({
    pageNumber: 1,
    pageSize: 50,
  });
  const { data: activeProducts = [] } = useGetProductsQuery({ isActive: true });
  const [cancelMyOrder, { isLoading: isCancelling }] = useCancelMyOrderMutation();

  const productMap = new Map(activeProducts.map((p) => [p.id, p]));

  const handleReorder = (order: OrderDto) => {
    if (!order.items || order.items.length === 0) {
      message.warning('Đơn hàng không có sản phẩm để mua lại.');
      return;
    }

    let addedCount = 0;
    let unavailableCount = 0;

    for (const item of order.items) {
      const product = productMap.get(item.productId);
      if (product) {
        dispatch(
          addToCart({
            item: {
              productId: product.id,
              sku: product.sku,
              name: product.name,
              sellingPrice: product.sellingPrice,
              categoryName: product.categoryName,
              imageUrl: product.imageUrl,
            },
            quantity: item.quantity,
          })
        );
        addedCount++;
      } else {
        unavailableCount++;
      }
    }

    if (addedCount === 0) {
      message.warning('Các sản phẩm trong đơn này hiện tạm ngưng kinh doanh.');
      return;
    }

    if (unavailableCount > 0) {
      message.info(`Đã thêm ${addedCount} mặt hàng vào giỏ (${unavailableCount} món hiện tạm hết/ngừng bán).`);
    } else {
      message.success(`Đã thêm lại ${addedCount} mặt hàng vào giỏ hàng!`);
    }
  };

  const handleCancelOrder = async (orderId: number) => {
    try {
      await cancelMyOrder(orderId).unwrap();
      message.success('Đã hủy đơn hàng thành công.');
    } catch (err: unknown) {
      const error = err as { data?: { description?: string; message?: string } };
      message.error(error?.data?.description || error?.data?.message || 'Không thể hủy đơn hàng này.');
    }
  };

  const orders: OrderDto[] = data?.items || [];

  const filteredOrders = orders.filter((order) => {
    if (activeStatus === 'ALL') return true;
    return normalizeOrderStatus(order.status) === activeStatus;
  });

  const tabItems = [
    { key: 'ALL', label: `Tất cả (${orders.length})` },
    { key: 'Pending', label: 'Chờ xác nhận' },
    { key: 'Confirmed', label: 'Đã xác nhận' },
    { key: 'Processing', label: 'Đang xử lý' },
    { key: 'Shipped', label: 'Đang giao' },
    { key: 'Completed', label: 'Hoàn thành' },
    { key: 'Cancelled', label: 'Đã hủy' },
  ];

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '24px 16px 48px 16px' }}>
      <div style={{ marginBottom: 24 }}>
        <Title level={2} style={{ margin: '0 0 6px 0' }}>
          Đơn mua của tôi
        </Title>
        <Text type="secondary">
          Theo dõi tiến độ đơn hàng và lịch sử mua sắm của bạn tại cửa hàng.
        </Text>
      </div>

      <Tabs
        activeKey={activeStatus}
        onChange={setActiveStatus}
        items={tabItems}
        size="large"
        style={{ marginBottom: 20 }}
      />

      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '60px 0' }}>
          <Spin size="large" tip="Đang tải lịch sử đơn hàng..." />
        </div>
      ) : filteredOrders.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="Không có đơn hàng nào trong mục này"
          style={{ padding: '60px 0' }}
        >
          <Button
            type="primary"
            onClick={() => navigate('/')}
            style={{ backgroundColor: '#0D9468', borderRadius: 8 }}
          >
            Mua sắm ngay
          </Button>
        </Empty>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {filteredOrders.map((order) => {
            const statusKey = normalizeOrderStatus(order.status);
            const currentStatus = statusConfig[statusKey] || {
              label: order.status,
              color: 'default',
              icon: null,
            };

            return (
              <Card
                key={order.id}
                style={{
                  borderRadius: '16px',
                  border: isDark ? '1px solid #303030' : '1px solid #e5e7eb',
                  boxShadow: isDark ? '0 2px 10px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.02)',
                }}
              >
                {/* Header card: Mã đơn, ngày đặt, trạng thái */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 12,
                    paddingBottom: 16,
                    borderBottom: isDark ? '1px solid #262626' : '1px solid #f1f5f9',
                  }}
                >
                  <Space size="middle" wrap>
                    <Text strong style={{ fontSize: '15px' }}>
                      Đơn hàng #{order.orderCode || order.id}
                    </Text>
                    <Text type="secondary" style={{ fontSize: '12.5px' }}>
                      {dayjs(order.createdAt).format('DD/MM/YYYY HH:mm')}
                    </Text>
                  </Space>

                  <Space size="small">
                    <Tag
                      color={currentStatus.color}
                      icon={currentStatus.icon}
                      style={{ borderRadius: 6, padding: '2px 8px', fontSize: 12 }}
                    >
                      {currentStatus.label}
                    </Tag>
                    {order.payment && (
                      <PaymentStatusTag status={order.payment.status} />
                    )}
                    {order.carrierName && (
                      <Tag
                        color="blue"
                        icon={<CarOutlined />}
                        style={{ borderRadius: 6, padding: '2px 8px', fontSize: 12 }}
                      >
                        {order.carrierName}
                      </Tag>
                    )}
                  </Space>
                </div>

                {/* Tracking & Carrier Info */}
                {order.trackingCode && (
                  <div
                    style={{
                      background: isDark ? '#1e293b' : '#eff6ff',
                      padding: '10px 14px',
                      borderRadius: 10,
                      marginTop: 12,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: 12.5,
                      border: isDark ? '1px solid #334155' : '1px solid #bfdbfe',
                    }}
                  >
                    <div>
                      <span style={{ color: '#64748b' }}>Mã vận đơn ({order.carrierName || 'Vận chuyển'}): </span>
                      <strong style={{ fontFamily: 'monospace', color: '#1d4ed8', fontSize: 13 }}>
                        {order.trackingCode}
                      </strong>
                      {order.estimatedDeliveryDate && (
                        <span style={{ marginLeft: 12, color: '#64748b' }}>
                          (Dự kiến giao: {dayjs(order.estimatedDeliveryDate).format('DD/MM/YYYY')})
                        </span>
                      )}
                    </div>
                    <Button
                      size="small"
                      type="link"
                      onClick={() => {
                        navigator.clipboard.writeText(order.trackingCode || '');
                        message.success('Đã sao chép mã vận đơn!');
                      }}
                    >
                      Sao chép mã
                    </Button>
                  </div>
                )}

                {/* Body card: Danh sách món hàng */}
                <div style={{ padding: '16px 0' }}>
                  {order.items && order.items.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {order.items.map((item) => (
                        <div
                          key={item.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 16,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            {productMap.get(item.productId)?.imageUrl ? (
                              <img
                                src={productMap.get(item.productId)!.imageUrl}
                                alt={item.productName}
                                style={{
                                  width: 48,
                                  height: 48,
                                  borderRadius: 8,
                                  objectFit: 'cover',
                                  border: isDark ? '1px solid #303030' : '1px solid #e5e7eb',
                                  flexShrink: 0,
                                }}
                              />
                            ) : (
                              <div
                                style={{
                                  width: 48,
                                  height: 48,
                                  borderRadius: 8,
                                  background: isDark ? '#262626' : '#f0fdf4',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: 18,
                                  flexShrink: 0,
                                }}
                              >
                                📦
                              </div>
                            )}
                            <div>
                              <Text
                                strong
                                style={{ fontSize: 14, cursor: productMap.has(item.productId) ? 'pointer' : 'default' }}
                                onClick={() => productMap.has(item.productId) && navigate(`/products/${item.productId}`)}
                              >
                                {item.productName}
                              </Text>
                              <div style={{ fontSize: 12, color: '#64748b' }}>
                                Số lượng: x{item.quantity} | Đơn giá: {item.unitPrice.toLocaleString('vi-VN')} ₫
                              </div>
                            </div>
                          </div>

                          <Text strong style={{ fontSize: 14 }}>
                            {item.subTotal.toLocaleString('vi-VN')} ₫
                          </Text>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <Text type="secondary">Chi tiết đơn hàng</Text>
                  )}
                </div>

                {/* Footer card: Địa chỉ giao & Tổng tiền */}
                <div
                  style={{
                    paddingTop: 16,
                    borderTop: isDark ? '1px solid #262626' : '1px solid #f1f5f9',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-end',
                    flexWrap: 'wrap',
                    gap: 16,
                  }}
                >
                  <div style={{ maxWidth: 500 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                      <EnvironmentOutlined style={{ color: '#0D9468' }} />
                      <Text style={{ fontSize: 13, fontWeight: 600 }}>
                        {order.recipientName} ({order.recipientPhone})
                      </Text>
                    </div>
                    <Paragraph
                      type="secondary"
                      style={{ margin: 0, fontSize: 12.5 }}
                      ellipsis={{ rows: 2 }}
                    >
                      {order.shippingAddress}
                    </Paragraph>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <Text type="secondary" style={{ fontSize: 13, display: 'block', marginBottom: 2 }}>
                      Thành tiền ({order.items?.length || 0} món):
                    </Text>
                    {order.discountAmount > 0 && (
                      <div style={{ fontSize: 12, color: '#0D9468', marginBottom: 2 }}>
                        Voucher {order.couponCode ? `(${order.couponCode})` : ''}: -{order.discountAmount.toLocaleString('vi-VN')} ₫
                      </div>
                    )}
                    <Text
                      strong
                      style={{
                        fontSize: 20,
                        color: '#0D9468',
                        fontWeight: 700,
                      }}
                    >
                      {order.totalAmount.toLocaleString('vi-VN')} ₫
                    </Text>

                    <div style={{ marginTop: 10, display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
                      {statusKey === 'Pending' && (
                        <ConfirmAction
                          title="Xác nhận hủy đơn hàng?"
                          description={`Đơn hàng #${order.orderCode || order.id} sẽ bị hủy ngay lập tức.`}
                          okText="Hủy đơn"
                          danger
                          onConfirm={() => handleCancelOrder(order.id)}
                        >
                          <Button
                            danger
                            size="small"
                            icon={<CloseCircleOutlined />}
                            loading={isCancelling}
                            style={{ borderRadius: 6 }}
                          >
                            Hủy đơn
                          </Button>
                        </ConfirmAction>
                      )}

                      {statusKey === 'Completed' && order.items && order.items.length > 0 && (
                        <Button
                          size="small"
                          icon={<StarOutlined />}
                          onClick={() => navigate(`/products/${order.items[0].productId}`)}
                          style={{ borderRadius: 6 }}
                        >
                          Đánh giá
                        </Button>
                      )}

                      <Button
                        type="primary"
                        size="small"
                        icon={<RedoOutlined />}
                        onClick={() => handleReorder(order)}
                        style={{ backgroundColor: '#0D9468', borderColor: '#0D9468', borderRadius: 6 }}
                      >
                        Mua lại
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CustomerOrdersPage;
