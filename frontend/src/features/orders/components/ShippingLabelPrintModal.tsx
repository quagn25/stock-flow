import React, { useRef, useMemo } from 'react';
import { Modal, Button, Tag } from 'antd';
import { PrinterOutlined, CloseOutlined, CarOutlined } from '@ant-design/icons';
import type { OrderDto } from '../types';
import { getStoreSettings } from '../../settings/storeSettings';
import { normalizePaymentMethod, normalizePaymentStatus } from '../orderEnums';

interface ShippingLabelPrintModalProps {
  visible: boolean;
  order: OrderDto | null;
  onClose: () => void;
}

export const ShippingLabelPrintModal: React.FC<ShippingLabelPrintModalProps> = ({
  visible,
  order,
  onClose,
}) => {
  const printContentRef = useRef<HTMLDivElement>(null);
  const storeSettings = useMemo(() => getStoreSettings(), []);

  if (!visible || !order) return null;

  const handlePrint = () => {
    window.print();
  };

  const paymentMethod = normalizePaymentMethod(order.payment?.method);
  const paymentStatus = normalizePaymentStatus(order.payment?.status);
  const isCod = paymentMethod === 'COD';
  const isPaid = paymentStatus === 'Paid';
  const isRefunded = paymentStatus === 'Refunded';
  const shouldCollectCod = isCod && !isPaid && !isRefunded;
  const carrier = order.carrierName || 'Giao Hàng Tiết Kiệm (GHTK)';
  const tracking = order.trackingCode || `SF-${order.orderCode.replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <Modal
      open={visible}
      onCancel={onClose}
      destroyOnHidden
      width={500}
      style={{ maxWidth: '95vw' }}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <CarOutlined style={{ color: '#2563eb', fontSize: 20 }} />
          <span>In Tem Dán Thùng Hàng A6 (100x150mm)</span>
        </div>
      }
      footer={[
        <Button key="close" icon={<CloseOutlined />} onClick={onClose}>
          Đóng (Esc)
        </Button>,
        <Button
          key="print"
          type="primary"
          icon={<PrinterOutlined />}
          style={{ background: '#2563eb', borderColor: '#2563eb' }}
          onClick={handlePrint}
        >
          In tem dán thùng ngay (Ctrl+P)
        </Button>,
      ]}
      styles={{ body: { display: 'flex', justifyContent: 'center', padding: '16px' } }}
    >
      {/* A6 Printable Parcel Thermal Label */}
      <div
        id="shipping-label-a6"
        ref={printContentRef}
        style={{
          width: '380px',
          height: '570px',
          background: '#ffffff',
          color: '#000000',
          fontFamily: "'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
          fontSize: '11px',
          lineHeight: '1.3',
          border: '2px solid #000000',
          padding: '10px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* Top Header: Carrier Brand & Service Type */}
        <div style={{ borderBottom: '2px solid #000000', paddingBottom: '6px', marginBottom: '6px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '15px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                {carrier}
              </div>
              <div style={{ fontSize: '10px', fontWeight: 700, color: '#333333' }}>DỊCH VỤ GIAO HÀNG NHANH TIÊU CHUẨN</div>
            </div>
            <Tag color="black" style={{ fontSize: '11px', fontWeight: 800, padding: '2px 8px', margin: 0, textTransform: 'uppercase' }}>
              TIÊU CHUẨN
            </Tag>
          </div>

          {/* Barcode representation */}
          <div style={{ textAlign: 'center', marginTop: '6px' }}>
            <div
              style={{
                height: '38px',
                background: 'repeating-linear-gradient(90deg, #000 0px, #000 2px, #fff 2px, #fff 4px, #000 4px, #000 7px, #fff 7px, #fff 9px)',
                margin: '0 auto',
                width: '85%',
              }}
            />
            <div style={{ fontSize: '12px', fontWeight: 800, letterSpacing: '2px', marginTop: '2px' }}>
              {tracking}
            </div>
          </div>
        </div>

        {/* Sender & Receiver Info */}
        <div style={{ display: 'flex', borderBottom: '2px solid #000000', paddingBottom: '6px', marginBottom: '6px' }}>
          {/* FROM */}
          <div style={{ width: '42%', borderRight: '1px dashed #000000', paddingRight: '6px' }}>
            <div style={{ fontWeight: 800, fontSize: '10px', textTransform: 'uppercase' }}>Người gửi:</div>
            <div style={{ fontWeight: 800, fontSize: '11px' }}>{storeSettings.storeName}</div>
            <div>Hotline: {storeSettings.hotline}</div>
            <div style={{ fontSize: '9.5px', color: '#333' }}>{storeSettings.address}</div>
          </div>

          {/* TO */}
          <div style={{ width: '58%', paddingLeft: '8px' }}>
            <div style={{ fontWeight: 800, fontSize: '10px', textTransform: 'uppercase' }}>Người nhận:</div>
            <div style={{ fontWeight: 900, fontSize: '13px' }}>{order.recipientName}</div>
            <div style={{ fontWeight: 900, fontSize: '14px', margin: '2px 0' }}>{order.recipientPhone}</div>
            <div style={{ fontWeight: 600, fontSize: '11px' }}>{order.shippingAddress}</div>
          </div>
        </div>

        {/* Package Content summary */}
        <div style={{ borderBottom: '2px solid #000000', paddingBottom: '6px', marginBottom: '6px', flex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '10.5px', marginBottom: '4px' }}>
            <span>NỘI DUNG ĐƠN HÀNG:</span>
            <span>Mã đơn: {order.orderCode}</span>
          </div>
          <div style={{ maxHeight: '110px', overflow: 'hidden' }}>
            {order.items.map((item, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', marginBottom: '2px' }}>
                <span style={{ flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {idx + 1}. {item.productName}
                </span>
                <span style={{ fontWeight: 700, marginLeft: '6px' }}>x{item.quantity}</span>
              </div>
            ))}
          </div>
          <div style={{ fontSize: '9.5px', color: '#444', marginTop: '4px', fontStyle: 'italic' }}>
            Tổng số lượng: {order.items.reduce((s, i) => s + i.quantity, 0)} sản phẩm.
          </div>
        </div>

        {/* COD & Payment Banner */}
        <div
          style={{
            border: '2px solid #000000',
            padding: '6px 8px',
            marginBottom: '6px',
            background: shouldCollectCod ? '#fef3c7' : isPaid ? '#f0fdf4' : '#fee2e2',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase' }}>
              TIỀN THU NGƯỜI NHẬN (COD):
            </div>
            <div style={{ fontSize: '9px', color: '#555' }}>
              {shouldCollectCod
                ? 'Thu đúng số tiền ghi trên phiếu'
                : isPaid
                ? 'Đã thanh toán trước - Không thu thêm'
                : isRefunded
                ? 'Đơn đã hoàn tiền'
                : 'Chưa xác nhận thanh toán - Kiểm tra trước khi giao'}
            </div>
          </div>
          <div style={{ fontSize: '18px', fontWeight: 900, color: shouldCollectCod ? '#b45309' : isPaid ? '#15803d' : '#b91c1c' }}>
            {shouldCollectCod ? `${order.totalAmount.toLocaleString('vi-VN')} đ` : '0 đ'}
          </div>
        </div>

        {/* Instructions & Signatures */}
        <div style={{ fontSize: '9.5px', borderTop: '1px solid #000000', paddingTop: '4px' }}>
          <div style={{ fontWeight: 800 }}>CHỈ DẪN GIAO HÀNG:</div>
          <div>• Cho xem hàng, không cho thử hàng.</div>
          <div>• Hàng thực phẩm thiết yếu, xin nhẹ tay &amp; giao đúng hẹn.</div>
          {order.shippingNotes && (
            <div style={{ fontWeight: 700, color: '#dc2626' }}>• Ghi chú: {order.shippingNotes}</div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', textAlign: 'center' }}>
            <div style={{ width: '45%' }}>
              <div style={{ fontWeight: 700 }}>Chữ ký người gửi</div>
              <div style={{ height: '24px', fontSize: '9px', fontStyle: 'italic', marginTop: '12px' }}>{storeSettings.storeName}</div>
            </div>
            <div style={{ width: '45%' }}>
              <div style={{ fontWeight: 700 }}>Chữ ký người nhận</div>
              <div style={{ height: '24px', fontSize: '8.5px', color: '#666', marginTop: '12px' }}>(Xác nhận nhận đủ hàng)</div>
            </div>
          </div>
        </div>
      </div>

      {/* Global CSS for A6 Parcel Thermal Label Print — only mounted while modal is open */}
      {visible && (
        <style>{`
          @media print {
            body * {
              visibility: hidden !important;
            }
            #shipping-label-a6, #shipping-label-a6 * {
              visibility: visible !important;
            }
            #shipping-label-a6 {
              position: fixed !important;
              left: 0 !important;
              top: 0 !important;
              width: 100mm !important;
              height: 150mm !important;
              margin: 0 !important;
              padding: 6mm !important;
              border: 1px solid #000 !important;
              background: #ffffff !important;
              color: #000000 !important;
              box-shadow: none !important;
            }
            .ant-modal-close, .ant-modal-footer, .ant-modal-header {
              display: none !important;
            }
            @page {
              size: 100mm 150mm;
              margin: 0;
            }
          }
        `}</style>
      )}
    </Modal>
  );
};
