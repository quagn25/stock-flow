import React from 'react';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { useParams, useLocation, Link, useNavigate } from 'react-router-dom';
import {
  Result,
  Button,
  Descriptions,
  Table,
  Tag,
  Divider,
  Steps,
  Spin,
  Grid,
} from 'antd';
import {
  CheckCircleFilled,
  ShoppingOutlined,
  ArrowLeftOutlined,
  QrcodeOutlined,
  CopyOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CarOutlined,
} from '@ant-design/icons';
import { useGetMyOrderByIdQuery } from '../orderApi';
import { useGetStoreSettingsQuery } from '../../settings/storeSettingsApi';
import { getStoreSettings } from '../../settings/storeSettings';
import { buildVietQrImageUrl } from '../../settings/vietqrBanks';
import { normalizePaymentMethod, normalizePaymentStatus, getPaymentMethodLabel } from '../orderEnums';
import type { OrderDto } from '../types';
import { STOREFRONT_COLORS, STOREFRONT_FONTS } from '../../../components/storefront/tokens';
import { useTheme } from '../../../context/ThemeContext';
import { message } from 'antd';

const { useBreakpoint } = Grid;

export const OrderSuccessPage: React.FC = () => {
  useDocumentTitle('Đặt Hàng Thành Công');
  const { orderId } = useParams<{ orderId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const screens = useBreakpoint();
  const isMobile = screens.md === false;

  const passedOrder = location.state?.order as OrderDto | undefined;
  const parsedOrderId = Number(orderId);
  const isValidOrderId = Number.isInteger(parsedOrderId) && parsedOrderId > 0;

  const { data: fetchedOrder, isLoading } = useGetMyOrderByIdQuery(parsedOrderId, {
    skip: !isValidOrderId || !!passedOrder,
  });
  const { data: remoteSettings } = useGetStoreSettingsQuery();
  const storeSettings = remoteSettings || getStoreSettings();

  const order = passedOrder || fetchedOrder;

  const formatMoney = (val?: number) => {
    return new Intl.NumberFormat('vi-VN').format(val || 0) + ' ₫';
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    message.success(`Đã sao chép ${label}!`);
  };

  if (isLoading && !order) {
    return (
      <div style={{ maxWidth: 900, margin: '80px auto', textAlign: 'center', padding: '0 24px' }}>
        <Spin size="large" />
        <div style={{ marginTop: 16, color: STOREFRONT_COLORS.primary, fontWeight: 600 }}>
          Đang tải thông tin đơn hàng...
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div style={{ maxWidth: 800, margin: '60px auto', textAlign: 'center', padding: '0 24px' }}>
        <Result
          status="warning"
          title="Không tìm thấy đơn hàng"
          subTitle="Mã đơn hàng không hợp lệ hoặc bạn không có quyền xem đơn hàng này."
          extra={[
            <Button
              type="primary"
              key="shop"
              onClick={() => navigate('/shop')}
              style={{ backgroundColor: STOREFRONT_COLORS.primary, borderColor: STOREFRONT_COLORS.primary }}
            >
              Tiếp tục mua hàng
            </Button>,
            <Button key="orders" onClick={() => navigate('/orders')}>
              Xem đơn mua của tôi
            </Button>,
          ]}
        />
      </div>
    );
  }

  const normalizedMethod = normalizePaymentMethod(order.payment?.method);
  const normalizedPayStatus = normalizePaymentStatus(order.payment?.status);
  const isBankTransfer = normalizedMethod === 'BankTransfer' || normalizedMethod === 'VNPay' || normalizedMethod === 'MoMo';
  const showVietQr = isBankTransfer && normalizedPayStatus !== 'Paid' && normalizedPayStatus !== 'Refunded';
  const orderCode = order.orderCode || `#SF-${order.id}`;

  // VietQR Napas247 URL theo cấu hình Admin
  const qrUrl = buildVietQrImageUrl(
    storeSettings.bankCode,
    storeSettings.bankAccount,
    order.totalAmount,
    `THANH TOAN ${orderCode}`,
    storeSettings.bankOwner
  );

  const getOrderStep = (status?: string | number): number => {
    const s = String(status ?? '').toLowerCase();
    switch (s) {
      case '2':
      case 'confirmed':
        return 1;
      case '3':
      case 'processing':
        return 2;
      case '4':
      case 'shipped':
        return 3;
      case '5':
      case 'completed':
        return 4;
      case '6':
      case 'cancelled':
        return 0;
      case '1':
      case 'pending':
      default:
        return 0;
    }
  };
  const isCancelled = String(order.status ?? '').toLowerCase() === 'cancelled' || String(order.status) === '6';
  const currentStep = getOrderStep(order.status);

  interface OrderSuccessItem {
    id?: number;
    productId: number;
    productName?: string;
    imageUrl?: string;
    unitPrice: number;
    quantity: number;
    subTotal?: number;
  }

  const itemColumns = [
    {
      title: 'Sản phẩm',
      dataIndex: 'productName',
      key: 'productName',
      render: (name: string, record: OrderSuccessItem) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img
            src={record.imageUrl || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=200&q=80'}
            alt={name}
            loading="lazy"
            style={{ width: 44, height: 44, borderRadius: 6, objectFit: 'cover', backgroundColor: isDark ? '#0f172a' : '#f1f5f9', padding: 2 }}
          />
          <div>
            <div style={{ fontWeight: 600, color: isDark ? '#f8fafc' : '#222222' }}>{name}</div>
            <div style={{ fontSize: 12, color: isDark ? '#94a3b8' : '#777777' }}>
              {formatMoney(record.unitPrice)}
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'SL',
      dataIndex: 'quantity',
      key: 'quantity',
      align: 'center' as const,
      render: (qty: number) => <strong>{qty}</strong>,
    },
    {
      title: 'Thành tiền',
      key: 'total',
      align: 'right' as const,
      render: (_: unknown, record: OrderSuccessItem) => (
        <span style={{ fontWeight: 700, color: STOREFRONT_COLORS.primary }}>
          {formatMoney(record.subTotal || record.unitPrice * record.quantity)}
        </span>
      ),
    },
  ];

  return (
    <div style={{ minHeight: '100vh', backgroundColor: isDark ? STOREFRONT_COLORS.darkBg : STOREFRONT_COLORS.bgLight, padding: '36px 24px 64px' }}>
      <div style={{ maxWidth: 1000, margin: '0 auto' }}>
        {/* ==========================================================
            1. SUCCESS BANNER
           ========================================================== */}
        <div
          style={{
            backgroundColor: isDark ? STOREFRONT_COLORS.darkCardBg : '#ffffff',
            borderRadius: 12,
            padding: isMobile ? '28px 20px' : '36px 32px',
            textAlign: 'center',
            border: `1px solid ${isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight}`,
            marginBottom: 24,
          }}
        >
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: '50%',
              backgroundColor: isDark ? 'rgba(13, 148, 104, 0.18)' : '#ecfdf5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
            }}
          >
            <CheckCircleFilled style={{ fontSize: 44, color: STOREFRONT_COLORS.primary }} />
          </div>

          <h1
            style={{
              fontFamily: STOREFRONT_FONTS.sans,
              fontSize: isMobile ? 24 : 30,
              fontWeight: 800,
              color: isDark ? '#ffffff' : STOREFRONT_COLORS.textDark,
              margin: '0 0 8px 0',
            }}
          >
            Đặt Hàng Thành Công!
          </h1>
          <p style={{ color: isDark ? '#cbd5e1' : STOREFRONT_COLORS.textMuted, fontSize: 15, maxWidth: 600, margin: '0 auto 16px' }}>
            Cảm ơn bạn đã đặt hàng tại <strong>StockFlow</strong>. Đơn hàng của bạn đã được tiếp nhận và sẽ sớm được xử lý.
          </p>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              backgroundColor: isDark ? '#0f172a' : STOREFRONT_COLORS.bgLight,
              padding: '6px 16px',
              borderRadius: 8,
              border: `1px solid ${isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight}`,
            }}
          >
            <span style={{ fontSize: 13, color: isDark ? '#94a3b8' : '#777777' }}>Mã đơn hàng:</span>
            <strong style={{ fontSize: 15, color: STOREFRONT_COLORS.primary, letterSpacing: '0.04em' }}>
              {orderCode}
            </strong>
            <Button
              type="text"
              size="small"
              icon={<CopyOutlined />}
              onClick={() => copyToClipboard(orderCode, 'mã đơn hàng')}
              style={{ color: isDark ? '#cbd5e1' : '#555555', padding: 0 }}
            />
          </div>
        </div>

        {/* ==========================================================
            2. ORDER PROGRESS STEPPER
           ========================================================== */}
        <div
          style={{
            backgroundColor: isDark ? '#1e293b' : '#ffffff',
            borderRadius: 16,
            padding: isMobile ? '20px 16px' : '28px 32px',
            border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
            boxShadow: '0 2px 10px rgba(0, 0, 0, 0.02)',
            marginBottom: 28,
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: STOREFRONT_COLORS.secondary, marginBottom: 20 }}>
            Tiến Trình Đơn Hàng
          </div>

          <Steps
            current={currentStep}
            status={isCancelled ? 'error' : 'process'}
            size="small"
            items={[
              {
                title: 'Đặt hàng',
                description: isCancelled ? 'Đã hủy đơn' : 'Đã tiếp nhận',
                icon: <CheckCircleOutlined />,
              },
              {
                title: 'Xác nhận đơn',
                description: currentStep >= 1 ? 'Đã xác nhận' : 'Chờ xác nhận',
                icon: <ClockCircleOutlined />,
              },
              {
                title: 'Chuẩn bị & Đóng gói',
                description: currentStep >= 2 ? 'Đang đóng gói' : 'Chờ xử lý',
              },
              {
                title: 'Đang giao hàng',
                description: currentStep >= 3 ? 'Đang giao' : 'Chờ giao',
                icon: <CarOutlined />,
              },
              {
                title: 'Hoàn tất',
                description: currentStep >= 4 ? 'Đã giao' : 'Chưa giao',
              },
            ]}
          />
        </div>

        {/* ==========================================================
            3. TWO COLUMNS: VIETQR / PAYMENT + ORDER SUMMARY
           ========================================================== */}
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 28 }}>
          {/* Left Column: Delivery Info & VietQR */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {/* Delivery Info Box */}
            <div
              style={{
                backgroundColor: isDark ? '#1e293b' : '#ffffff',
                borderRadius: 16,
                padding: '24px 24px',
                border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
              }}
            >
              <h3 style={{ fontSize: 16, fontWeight: 800, margin: '0 0 16px 0', color: isDark ? '#ffffff' : '#222222' }}>
                Thông Tin Giao Nhận
              </h3>
              <Descriptions column={1} size="small" bordered={false}>
                <Descriptions.Item label={<span style={{ color: isDark ? '#94a3b8' : '#777777' }}>Người nhận</span>}>
                  <strong>{order.recipientName}</strong>
                </Descriptions.Item>
                <Descriptions.Item label={<span style={{ color: isDark ? '#94a3b8' : '#777777' }}>Số điện thoại</span>}>
                  <strong>{order.recipientPhone}</strong>
                </Descriptions.Item>
                <Descriptions.Item label={<span style={{ color: isDark ? '#94a3b8' : '#777777' }}>Địa chỉ</span>}>
                  <span>{order.shippingAddress}</span>
                </Descriptions.Item>
                <Descriptions.Item label={<span style={{ color: isDark ? '#94a3b8' : '#777777' }}>Hình thức thanh toán</span>}>
                  <Tag color={isBankTransfer ? 'blue' : 'green'} style={{ fontWeight: 600 }}>
                    {getPaymentMethodLabel(order.payment?.method)}
                  </Tag>
                </Descriptions.Item>
              </Descriptions>
            </div>

            {/* VietQR Bank Transfer Card */}
            {showVietQr && (
              <div
                style={{
                  backgroundColor: isDark ? '#1e293b' : '#ffffff',
                  borderRadius: 16,
                  padding: '24px 24px',
                  border: `1.5px solid ${STOREFRONT_COLORS.primary}`,
                  boxShadow: '0 6px 20px rgba(13, 148, 104, 0.1)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <QrcodeOutlined style={{ fontSize: 20, color: STOREFRONT_COLORS.primary }} />
                  <h3 style={{ fontSize: 16, fontWeight: 800, margin: 0, color: STOREFRONT_COLORS.primary }}>
                    Quét Mã VietQR Thanh Toán Nhanh
                  </h3>
                </div>

                <p style={{ fontSize: 13, color: isDark ? '#cbd5e1' : '#666666', lineHeight: 1.5, marginBottom: 16 }}>
                  Mở ứng dụng ngân hàng hoặc MoMo của bạn và quét mã QR bên dưới để thanh toán chính xác số tiền và nội dung.
                </p>

                <div style={{ textAlign: 'center', marginBottom: 16 }}>
                  <img
                    src={qrUrl}
                    alt="VietQR Napas247"
                    loading="lazy"
                    style={{
                      maxWidth: 240,
                      width: '100%',
                      borderRadius: 12,
                      border: '1px solid #ece7dd',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                    }}
                  />
                </div>

                <div
                  style={{
                    backgroundColor: isDark ? '#0f172a' : '#f7f4ee',
                    padding: '12px 16px',
                    borderRadius: 8,
                    fontSize: 13,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: isDark ? '#94a3b8' : '#777777' }}>Ngân hàng:</span>
                    <strong>{storeSettings.bankName || storeSettings.bankCode}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: isDark ? '#94a3b8' : '#777777' }}>Số tài khoản:</span>
                    <div>
                      <strong>{storeSettings.bankAccount}</strong>
                      <Button
                        type="text"
                        size="small"
                        icon={<CopyOutlined />}
                        onClick={() => copyToClipboard(storeSettings.bankAccount, 'Số tài khoản')}
                      />
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: isDark ? '#94a3b8' : '#777777' }}>Chủ tài khoản:</span>
                    <strong>{storeSettings.bankOwner}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: isDark ? '#94a3b8' : '#777777' }}>Nội dung:</span>
                    <div>
                      <strong style={{ color: STOREFRONT_COLORS.primary }}>THANH TOAN {orderCode}</strong>
                      <Button
                        type="text"
                        size="small"
                        icon={<CopyOutlined />}
                        onClick={() => copyToClipboard(`THANH TOAN ${orderCode}`, 'nội dung chuyển khoản')}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Order Items & Pricing Breakdown */}
          <div
            style={{
              backgroundColor: isDark ? '#1e293b' : '#ffffff',
              borderRadius: 16,
              padding: '24px 24px',
              border: isDark ? '1px solid #334155' : '1px solid #ece7dd',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <h3 style={{ fontSize: 16, fontWeight: 800, margin: '0 0 16px 0', color: isDark ? '#ffffff' : STOREFRONT_COLORS.textDark }}>
              Danh Sách Sản Phẩm Trong Đơn ({order.items?.length || 0})
            </h3>

            <Table
              dataSource={order.items || []}
              columns={itemColumns}
              rowKey={(r: OrderSuccessItem) => r.id || r.productId}
              pagination={false}
              size="small"
              scroll={{ x: 'max-content' }}
              style={{ marginBottom: 20 }}
            />

            <Divider style={{ margin: '8px 0 16px' }} />

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: isDark ? '#cbd5e1' : '#666666' }}>
                <span>Tạm tính hàng hóa:</span>
                <span>{formatMoney(order.subTotal || order.totalAmount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: isDark ? '#cbd5e1' : '#666666' }}>
                <span>Phí vận chuyển:</span>
                <span>{order.shippingFee ? formatMoney(order.shippingFee) : 'Chưa áp phí'}</span>
              </div>
              {order.discountAmount ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#16a34a' }}>
                  <span>Khuyến mãi / Voucher:</span>
                  <span>-{formatMoney(order.discountAmount)}</span>
                </div>
              ) : null}

              <Divider style={{ margin: '8px 0' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span style={{ fontSize: 16, fontWeight: 800, color: isDark ? '#ffffff' : '#222222' }}>
                  Tổng thanh toán:
                </span>
                <span style={{ fontSize: 24, fontWeight: 900, color: STOREFRONT_COLORS.primary }}>
                  {formatMoney(order.totalAmount)}
                </span>
              </div>
            </div>

            <div style={{ marginTop: 'auto', paddingTop: 28, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Link to="/orders" style={{ width: '100%' }}>
                <Button
                  type="primary"
                  block
                  size="large"
                  icon={<ShoppingOutlined />}
                  style={{
                    backgroundColor: STOREFRONT_COLORS.primary,
                    borderColor: STOREFRONT_COLORS.primary,
                    borderRadius: 8,
                    fontWeight: 700,
                    height: 46,
                  }}
                >
                  Xem đơn mua của tôi
                </Button>
              </Link>

              <Link to="/shop" style={{ width: '100%' }}>
                <Button
                  block
                  size="large"
                  icon={<ArrowLeftOutlined />}
                  style={{
                    borderRadius: 8,
                    fontWeight: 600,
                    height: 44,
                  }}
                >
                  Tiếp tục mua hàng
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderSuccessPage;
