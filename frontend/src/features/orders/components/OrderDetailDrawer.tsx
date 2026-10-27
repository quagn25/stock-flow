import React, { useState } from 'react';
import { Drawer, Descriptions, Divider, Spin, Button } from 'antd';
import { PrinterOutlined } from '@ant-design/icons';
import WarehouseDocumentPrintModal from '../../../components/common/WarehouseDocumentPrintModal';
import { useGetAdminOrderByIdQuery } from '../orderApi';
import OrderStatusTag from './OrderStatusTag';
import PaymentStatusTag from './PaymentStatusTag';
import OrderItemsTable from './OrderItemsTable';
import OrderActions from './OrderActions';

interface Props {
  orderId: number | null;
  onClose: () => void;
}

const OrderDetailDrawer: React.FC<Props> = ({ orderId, onClose }) => {
  const [showPrintModal, setShowPrintModal] = useState<boolean>(false);
  const { data: order, isLoading, isError } = useGetAdminOrderByIdQuery(orderId as number, {
    skip: !orderId,
  });

  return (
    <Drawer
      title={`Chi tiết đơn hàng: ${order?.orderCode || ''}`}
      width={720}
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
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
            <OrderActions order={order} />
            <Button
              icon={<PrinterOutlined />}
              onClick={() => setShowPrintModal(true)}
              style={{ fontWeight: 600 }}
            >
              In Phiếu Xuất Kho
            </Button>
          </div>
          <Descriptions title="Thông tin người nhận" bordered column={1} size="small">
            <Descriptions.Item label="Khách hàng">{order.customerName}</Descriptions.Item>
            <Descriptions.Item label="Tên người nhận">{order.recipientName}</Descriptions.Item>
            <Descriptions.Item label="Số điện thoại">{order.recipientPhone}</Descriptions.Item>
            <Descriptions.Item label="Địa chỉ giao hàng">{order.shippingAddress}</Descriptions.Item>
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
              {order.payment?.method || 'N/A'}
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
            <div>Phí giao hàng: {order.shippingFee.toLocaleString('vi-VN')} đ</div>
            <div>Giảm giá: {order.discountAmount.toLocaleString('vi-VN')} đ</div>
            <div style={{ fontSize: '1.2em', color: 'red', marginTop: 8 }}>
              Tổng cộng: {order.totalAmount.toLocaleString('vi-VN')} đ
            </div>
          </div>
        </div>
      )}
      {showPrintModal && order && (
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
    </Drawer>
  );
};

export default OrderDetailDrawer;
