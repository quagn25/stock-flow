import React, { useState } from 'react';
import { Drawer, Descriptions, Divider, Spin, Button, Tag, Grid } from 'antd';
import { PrinterOutlined, CarOutlined, EditOutlined } from '@ant-design/icons';
import WarehouseDocumentPrintModal from '../../../components/common/WarehouseDocumentPrintModal';
import { useGetAdminOrderByIdQuery } from '../orderApi';
import OrderStatusTag from './OrderStatusTag';
import PaymentStatusTag from './PaymentStatusTag';
import PaymentMethodTag from '../../payments/components/PaymentMethodTag';
import OrderItemsTable from './OrderItemsTable';
import OrderActions from './OrderActions';
import { ShippingLabelPrintModal } from './ShippingLabelPrintModal';
import { ShippingUpdateModal } from './ShippingUpdateModal';

interface Props {
  orderId: number | null;
  onClose: () => void;
}

const OrderDetailDrawer: React.FC<Props> = ({ orderId, onClose }) => {
  const screens = Grid.useBreakpoint();
  const isMobile = screens.md === false;
  const [showPrintModal, setShowPrintModal] = useState<boolean>(false);
  const [showLabelModal, setShowLabelModal] = useState<boolean>(false);
  const [showShippingUpdateModal, setShowShippingUpdateModal] = useState<boolean>(false);
  const [prevOrderId, setPrevOrderId] = useState<number | null>(orderId);

  if (prevOrderId !== orderId) {
    setPrevOrderId(orderId);
    setShowPrintModal(false);
    setShowLabelModal(false);
    setShowShippingUpdateModal(false);
  }

  const { data: order, isLoading, isError } = useGetAdminOrderByIdQuery(orderId as number, {
    skip: !orderId,
  });

  const normalizedStatus = String(order?.status ?? '').toLowerCase();
  const isTerminalOrder =
    normalizedStatus === 'completed' ||
    normalizedStatus === 'cancelled' ||
    normalizedStatus === '5' ||
    normalizedStatus === '6';

  return (
    <Drawer
      title={`Chi tiết đơn hàng: ${order?.orderCode || ''}`}
      width={isMobile ? '100%' : 740}
      open={!!orderId}
      onClose={onClose}
    >
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: 50 }}>
          <Spin size="large" />
        </div>
      ) : isError || !order ? (
        <div style={{ color: 'red' }}>Không thể tải thông tin đơn hàng hoặc đơn hàng không tồn tại.</div>
      ) : (
        <div>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
            <OrderActions order={order} />
            <Button
              icon={<PrinterOutlined />}
              onClick={() => setShowPrintModal(true)}
              style={{ fontWeight: 600 }}
            >
              In Phiếu Xuất Kho
            </Button>
            <Button
              icon={<CarOutlined />}
              onClick={() => setShowLabelModal(true)}
              disabled={isTerminalOrder}
              style={{ fontWeight: 600, color: isTerminalOrder ? undefined : '#2563eb', borderColor: isTerminalOrder ? undefined : '#93c5fd' }}
            >
              In Tem Bưu Kiện A6
            </Button>
            <Button
              icon={<EditOutlined />}
              disabled={isTerminalOrder}
              onClick={() => setShowShippingUpdateModal(true)}
            >
              Gán Mã Vận Đơn
            </Button>
          </div>

          <Descriptions title="Thông tin người nhận" bordered column={1} size="small">
            <Descriptions.Item label="Khách hàng">{order.customerName}</Descriptions.Item>
            <Descriptions.Item label="Tên người nhận">{order.recipientName}</Descriptions.Item>
            <Descriptions.Item label="Số điện thoại">{order.recipientPhone}</Descriptions.Item>
            <Descriptions.Item label="Địa chỉ giao hàng">{order.shippingAddress}</Descriptions.Item>
          </Descriptions>

          <Divider />

          {/* Logistics & Shipping Section */}
          <Descriptions
            title={
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Vận chuyển & Giao nhận</span>
                <Button
                  size="small"
                  type="link"
                  icon={<EditOutlined />}
                  disabled={isTerminalOrder}
                  onClick={() => setShowShippingUpdateModal(true)}
                >
                  Chỉnh sửa
                </Button>
              </div>
            }
            bordered
            column={isMobile ? 1 : 2}
            size="small"
          >
            <Descriptions.Item label="Đơn vị vận chuyển">
              {order.carrierName ? (
                <Tag color="blue">{order.carrierName}</Tag>
              ) : (
                <span style={{ color: '#94a3b8' }}>Chưa gán đơn vị VC</span>
              )}
            </Descriptions.Item>
            <Descriptions.Item label="Mã vận đơn (Tracking)">
              {order.trackingCode ? (
                <strong style={{ color: '#2563eb', fontFamily: 'monospace' }}>
                  {order.trackingCode}
                </strong>
              ) : (
                <span style={{ color: '#94a3b8' }}>Chưa có mã tracking</span>
              )}
            </Descriptions.Item>
            <Descriptions.Item label="Dự kiến giao">
              {order.estimatedDeliveryDate
                ? new Date(order.estimatedDeliveryDate).toLocaleDateString('vi-VN')
                : 'Tiêu chuẩn'}
            </Descriptions.Item>
            <Descriptions.Item label="Ghi chú shipper">
              {order.shippingNotes || 'Không có'}
            </Descriptions.Item>
          </Descriptions>

          <Divider />

          <Descriptions title="Thông tin chung" bordered column={2} size="small">
            <Descriptions.Item label="Trạng thái">
              <OrderStatusTag status={order.status} />
            </Descriptions.Item>
            <Descriptions.Item label="Ngày tạo">
              {new Date(order.createdAt).toLocaleString('vi-VN')}
            </Descriptions.Item>
            <Descriptions.Item label="Phương thức TT">
              <PaymentMethodTag method={order.payment?.method} />
            </Descriptions.Item>
            <Descriptions.Item label="Trạng thái TT">
              <PaymentStatusTag status={order.payment?.status} />
            </Descriptions.Item>
            {order.updatedAt && (
              <Descriptions.Item label="Ngày cập nhật" span={2}>
                {new Date(order.updatedAt).toLocaleString('vi-VN')}
              </Descriptions.Item>
            )}
          </Descriptions>

          <Divider />
          <h3>Sản phẩm</h3>
          <OrderItemsTable items={order.items || []} />
          
          <div style={{ marginTop: 16, textAlign: 'right', fontWeight: 'bold' }}>
            <div>Tạm tính: {order.subTotal.toLocaleString('vi-VN')} đ</div>
            <div>Phí vận chuyển: {order.shippingFee.toLocaleString('vi-VN')} đ</div>
            {order.discountAmount > 0 && (
              <div style={{ color: '#0D9468' }}>
                Giảm giá Voucher {order.couponCode ? `(${order.couponCode})` : ''}: -{order.discountAmount.toLocaleString('vi-VN')} đ
              </div>
            )}
            <div style={{ fontSize: '1.2em', marginTop: 8, color: '#16a34a' }}>
              Tổng tiền: {order.totalAmount.toLocaleString('vi-VN')} đ
            </div>
          </div>

          {/* Outbound Warehouse Document Print Modal */}
          {showPrintModal && (
            <WarehouseDocumentPrintModal
              visible={showPrintModal}
              onClose={() => setShowPrintModal(false)}
              type="outbound"
              documentCode={order.orderCode}
              documentDate={order.createdAt}
              partnerName={order.recipientName || order.customerName}
              partnerPhone={order.recipientPhone}
              partnerAddress={order.shippingAddress}
              reason="Xuất kho giao hàng cho khách hàng theo đơn hàng trực tuyến"
              items={(order.items || []).map((i) => ({
                id: i.id,
                sku: i.productSku,
                name: i.productName,
                unit: 'Kg',
                quantityOrder: i.quantity,
                quantityActual: i.quantity,
                unitPrice: i.unitPrice,
                subTotal: i.subTotal,
              }))}
              subTotal={order.subTotal}
              shippingFee={order.shippingFee}
              discountAmount={order.discountAmount}
              totalAmount={order.totalAmount}
            />
          )}

          {/* Shipping Parcel Label Modal */}
          {showLabelModal && (
            <ShippingLabelPrintModal
              visible={showLabelModal}
              order={order}
              onClose={() => setShowLabelModal(false)}
            />
          )}

          {/* Shipping Details Update Modal */}
          <ShippingUpdateModal
            visible={showShippingUpdateModal}
            order={order}
            onClose={() => setShowShippingUpdateModal(false)}
            onOpenPrintLabel={() => setShowLabelModal(true)}
          />
        </div>
      )}
    </Drawer>
  );
};

export default OrderDetailDrawer;
