import React, { useRef, useState, useMemo } from 'react';
import { Modal, Button, Radio, Space } from 'antd';
import { PrinterOutlined, CloseOutlined, CheckCircleOutlined } from '@ant-design/icons';
import type { PosCheckoutResponseDto } from '../types';
import { getStoreSettings } from '../../settings/storeSettings';

interface ReceiptPrintModalProps {
  visible: boolean;
  order: PosCheckoutResponseDto | null;
  onClose: () => void;
}

export const ReceiptPrintModal: React.FC<ReceiptPrintModalProps> = ({
  visible,
  order,
  onClose,
}) => {
  const [paperSize, setPaperSize] = useState<'k80' | 'a5'>('k80');
  const printContentRef = useRef<HTMLDivElement>(null);
  const storeSettings = useMemo(() => getStoreSettings(), []);

  if (!visible || !order) return null;

  const handlePrint = () => {
    window.print();
  };

  const formattedDate = new Date(order.createdAt).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <Modal
      open={visible}
      onCancel={onClose}
      destroyOnHidden
      width={paperSize === 'k80' ? 440 : 680}
      style={{ maxWidth: '95vw' }}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <CheckCircleOutlined style={{ color: '#10b981', fontSize: 20 }} />
          <span>Thanh toán thành công & In hóa đơn</span>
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
          style={{ background: '#10b981', borderColor: '#10b981' }}
          onClick={handlePrint}
        >
          In hóa đơn ngay
        </Button>,
      ]}
      styles={{ body: { maxHeight: '75vh', overflowY: 'auto', padding: '16px 20px' } }}
    >
      {/* Control bar */}
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Space>
          <span style={{ fontSize: 13, color: '#64748b' }}>Khổ giấy:</span>
          <Radio.Group
            value={paperSize}
            onChange={(e) => setPaperSize(e.target.value)}
            size="small"
            optionType="button"
            buttonStyle="solid"
          >
            <Radio.Button value="k80">K80 (80mm nhiệt)</Radio.Button>
            <Radio.Button value="a5">A5 (Văn phòng)</Radio.Button>
          </Radio.Group>
        </Space>
      </div>

      {/* Styled Printable Receipt */}
      <div
        id="thermal-receipt"
        ref={printContentRef}
        style={{
          width: paperSize === 'k80' ? '300px' : '100%',
          margin: '0 auto',
          padding: paperSize === 'k80' ? '12px' : '24px',
          background: '#ffffff',
          color: '#111827',
          fontFamily: "'Courier New', Courier, monospace",
          fontSize: paperSize === 'k80' ? '12px' : '14px',
          lineHeight: '1.4',
          border: '1px dashed #cbd5e1',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
        }}
      >
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 12 }}>
          <h2 style={{ margin: '0 0 4px 0', fontSize: 16, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.5 }}>
            {storeSettings.storeName}
          </h2>
          <div style={{ fontSize: 11, color: '#475569' }}>{storeSettings.slogan}</div>
          <div style={{ fontSize: 11, color: '#475569' }}>{storeSettings.address}</div>
          <div style={{ fontSize: 11, color: '#475569' }}>Hotline: {storeSettings.hotline}</div>
          <div style={{ marginTop: 8, fontWeight: 700, fontSize: 14 }}>HÓA ĐƠN BÁN LẺ</div>
        </div>

        {/* Order Details */}
        <div style={{ borderTop: '1px dashed #94a3b8', borderBottom: '1px dashed #94a3b8', padding: '6px 0', marginBottom: 8, fontSize: 11 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Số HĐ:</span>
            <strong>{order.orderCode}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Ngày in:</span>
            <span>{formattedDate}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Thu ngân:</span>
            <span>{order.cashierName}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Khách hàng:</span>
            <span>{order.customerName} {order.customerPhone ? `(${order.customerPhone})` : ''}</span>
          </div>
        </div>

        {/* Items Table */}
        <div style={{ marginBottom: 8 }}>
          <div style={{ display: 'flex', fontWeight: 700, borderBottom: '1px solid #94a3b8', paddingBottom: 4, marginBottom: 4, fontSize: 11 }}>
            <span style={{ flex: 1 }}>Mặt hàng</span>
            <span style={{ width: 36, textAlign: 'center' }}>SL</span>
            <span style={{ width: 64, textAlign: 'right' }}>Đơn giá</span>
            <span style={{ width: 70, textAlign: 'right' }}>T.Tiền</span>
          </div>
          {order.items.map((item, idx) => (
            <div key={idx} style={{ marginBottom: 4, fontSize: 11 }}>
              <div style={{ fontWeight: 600 }}>{item.productName}</div>
              <div style={{ display: 'flex', color: '#475569' }}>
                <span style={{ flex: 1, fontSize: 10 }}>{item.sku} {item.unit ? `(${item.unit})` : ''}</span>
                <span style={{ width: 36, textAlign: 'center' }}>{item.quantity}</span>
                <span style={{ width: 64, textAlign: 'right' }}>{item.unitPrice.toLocaleString('vi-VN')}</span>
                <span style={{ width: 70, textAlign: 'right', fontWeight: 600, color: '#111827' }}>
                  {item.lineTotal.toLocaleString('vi-VN')}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Calculation Summary */}
        <div style={{ borderTop: '1px dashed #94a3b8', paddingTop: 6, marginBottom: 8, fontSize: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
            <span>Tiền hàng:</span>
            <span>{order.subTotal.toLocaleString('vi-VN')} đ</span>
          </div>
          {order.discountAmount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2, color: '#dc2626' }}>
              <span>Chiết khấu:</span>
              <span>-{order.discountAmount.toLocaleString('vi-VN')} đ</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', margin: '4px 0', fontSize: 14, fontWeight: 800 }}>
            <span>TỔNG CỘNG:</span>
            <span>{order.totalAmount.toLocaleString('vi-VN')} đ</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2, fontSize: 11 }}>
            <span>Hình thức:</span>
            <span>{order.paymentMethod === 'Cash' ? 'Tiền mặt' : 'Chuyển khoản (VietQR)'}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2, fontSize: 11 }}>
            <span>Khách đưa:</span>
            <span>{order.customerPaidAmount.toLocaleString('vi-VN')} đ</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2, fontSize: 11, fontWeight: 700 }}>
            <span>Tiền thối:</span>
            <span>{order.changeAmount.toLocaleString('vi-VN')} đ</span>
          </div>
        </div>

        {/* Footer */}
        <div style={{ textAlign: 'center', marginTop: 12, borderTop: '1px dashed #94a3b8', paddingTop: 8, fontSize: 11 }}>
          <div style={{ fontWeight: 700 }}>{storeSettings.receiptFooter}</div>
          <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>{storeSettings.returnPolicy}</div>
          <div style={{ marginTop: 6, fontSize: 10, letterSpacing: 2 }}>* * * * * * * * * * * *</div>
        </div>
      </div>

      {/* Global CSS media print isolation — only mounted while modal is open */}
      {visible && (
        <style>{`
          @media print {
            body * {
              visibility: hidden !important;
            }
            #thermal-receipt, #thermal-receipt * {
              visibility: visible !important;
            }
            #thermal-receipt {
              position: fixed !important;
              left: 0 !important;
              top: 0 !important;
              width: ${paperSize === 'k80' ? '80mm' : '100%'} !important;
              max-height: none !important;
              overflow: visible !important;
              background: #ffffff !important;
              color: #000000 !important;
              border: none !important;
              box-shadow: none !important;
              padding: 8px !important;
              margin: 0 !important;
            }
            .ant-modal-close, .ant-modal-footer, .ant-modal-header {
              display: none !important;
            }
            @page {
              size: ${paperSize === 'k80' ? '80mm auto' : 'A5 portrait'};
              margin: 0;
            }
          }
        `}</style>
      )}
    </Modal>
  );
};
