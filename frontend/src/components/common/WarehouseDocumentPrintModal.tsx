import React, { useRef } from 'react';
import { Modal, Button, Table } from 'antd';
import { PrinterOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { getStoreSettings } from '../../features/settings/storeSettings';

export interface DocumentPrintItem {
  id?: number | string;
  sku: string;
  name: string;
  unit?: string;
  quantityOrder: number;
  quantityActual: number;
  unitPrice: number;
  subTotal: number;
}

export interface WarehouseDocumentPrintProps {
  visible: boolean;
  onClose: () => void;
  type: 'inbound' | 'outbound'; // inbound = Nhập kho, outbound = Xuất kho
  documentCode: string;
  documentDate: string | Date;
  partnerName: string; // NCC hoặc Khách hàng
  partnerPhone?: string;
  partnerAddress?: string;
  warehouseName?: string;
  reason?: string;
  items: DocumentPrintItem[];
  subTotal: number;
  shippingFee?: number;
  discountAmount?: number;
  totalAmount: number;
  creatorName?: string;
}

// eslint-disable-next-line react-refresh/only-export-components
export function docTienBangChu(number: number): string {
  if (!Number.isFinite(number) || number === 0) return 'Không đồng';
  if (number < 0) return 'Âm ' + docTienBangChu(Math.abs(number)).toLowerCase();

  const ChuSo = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
  const Tien = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ', 'triệu tỷ'];

  function docSoBaChuSo(baso: number, daydu: boolean): string {
    const tram = Math.floor(baso / 100);
    const chuc = Math.floor((baso % 100) / 10);
    const donvi = baso % 10;
    let ketqua = '';

    if (tram === 0 && chuc === 0 && donvi === 0) return '';

    if (daydu || tram > 0) {
      ketqua += ChuSo[tram] + ' trăm ';
      if (chuc === 0 && donvi > 0) ketqua += 'lẻ ';
    }

    if (chuc === 1) {
      ketqua += 'mười ';
    } else if (chuc > 1) {
      ketqua += ChuSo[chuc] + ' mươi ';
    }

    if (chuc > 0 && donvi === 1) {
      if (chuc === 1) ketqua += 'một ';
      else ketqua += 'mốt ';
    } else if (chuc > 0 && donvi === 5) {
      ketqua += 'lăm ';
    } else if (donvi > 0) {
      ketqua += ChuSo[donvi] + ' ';
    }

    return ketqua.trim();
  }

  let s = Math.round(number);
  const groups: number[] = [];
  while (s > 0) {
    groups.push(s % 1000);
    s = Math.floor(s / 1000);
  }

  const words: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (g > 0) {
      const isFull = i < groups.length - 1;
      const text = docSoBaChuSo(g, isFull);
      if (text) {
        words.push(text + ' ' + Tien[i]);
      }
    }
  }

  const finalStr = words.join(' ').trim() + ' đồng chẵn';
  return finalStr.charAt(0).toUpperCase() + finalStr.slice(1);
}

export const WarehouseDocumentPrintModal: React.FC<WarehouseDocumentPrintProps> = ({
  visible,
  onClose,
  type,
  documentCode,
  documentDate,
  partnerName,
  partnerPhone,
  partnerAddress,
  warehouseName = 'Kho Tổng StockFlow - 123 Đường Cầu Giấy, P. Dịch Vọng Hậu, TP. Hà Nội',
  reason,
  items,
  subTotal,
  shippingFee = 0,
  discountAmount = 0,
  totalAmount,
  creatorName = 'Thủ kho phụ trách',
}) => {
  const printContentRef = useRef<HTMLDivElement>(null);

  const isInbound = type === 'inbound';
  const docTitle = isInbound ? 'PHIẾU NHẬP KHO' : 'PHIẾU XUẤT KHO';
  const partnerLabel = isInbound ? 'Đơn vị giao hàng (Nhà cung cấp)' : 'Người nhận hàng (Khách hàng)';
  const defaultReason = isInbound
    ? 'Nhập hàng hóa theo Đơn đặt hàng / Hợp đồng cung ứng nông sản sạch'
    : 'Xuất kho giao hàng theo Đơn đặt hàng của khách hàng';

  const handlePrint = () => {
    window.print();
  };

  const columns = [
    {
      title: 'STT',
      key: 'stt',
      width: 50,
      align: 'center' as const,
      render: (_: unknown, __: DocumentPrintItem, index: number) => index + 1,
    },
    {
      title: 'Tên Hàng Hóa, Quy Cách',
      dataIndex: 'name',
      key: 'name',
      render: (name: string, record: DocumentPrintItem) => (
        <div>
          <div style={{ fontWeight: 600, color: '#0f172a' }}>{name}</div>
          <div style={{ fontSize: 11, color: '#64748b' }}>Mã SKU: {record.sku}</div>
        </div>
      ),
    },
    {
      title: 'ĐVT',
      dataIndex: 'unit',
      key: 'unit',
      width: 65,
      align: 'center' as const,
      render: (u?: string) => u || 'Kg',
    },
    {
      title: 'SL Chứng Từ',
      dataIndex: 'quantityOrder',
      key: 'quantityOrder',
      width: 100,
      align: 'right' as const,
      render: (qty: number) => qty.toLocaleString(),
    },
    {
      title: 'SL Thực Tế',
      dataIndex: 'quantityActual',
      key: 'quantityActual',
      width: 95,
      align: 'right' as const,
      render: (qty: number) => <strong>{qty.toLocaleString()}</strong>,
    },
    {
      title: 'Đơn Giá (₫)',
      dataIndex: 'unitPrice',
      key: 'unitPrice',
      width: 115,
      align: 'right' as const,
      render: (val: number) => val.toLocaleString(),
    },
    {
      title: 'Thành Tiền (₫)',
      dataIndex: 'subTotal',
      key: 'subTotal',
      width: 130,
      align: 'right' as const,
      render: (val: number) => <strong style={{ color: '#0f172a' }}>{val.toLocaleString()}</strong>,
    },
  ];

  return (
    <Modal
      open={visible}
      onCancel={onClose}
      destroyOnHidden
      width={880}
      style={{ top: 20, maxWidth: '96vw' }}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <PrinterOutlined style={{ color: '#059669', fontSize: 18 }} />
          <span>Xem Trước Bản In & Xuất Chứng Từ Kho: {documentCode}</span>
        </div>
      }
      footer={[
        <Button key="close" onClick={onClose}>
          Đóng
        </Button>,
        <Button key="print" type="primary" icon={<PrinterOutlined />} onClick={handlePrint} style={{ backgroundColor: '#059669' }}>
          In Phiếu (A4 / A5)
        </Button>,
      ]}
    >
      <div
        ref={printContentRef}
        id="warehouse-print-content"
        style={{
          backgroundColor: '#ffffff',
          color: '#0f172a',
          padding: '24px 28px',
          borderRadius: 8,
          fontFamily: "'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
          fontSize: 13,
          lineHeight: 1.5,
        }}
      >
        {/* Style tag for print media */}
        <style dangerouslySetInnerHTML={{
          __html: `
            @media print {
              body * {
                visibility: hidden !important;
              }
              #warehouse-print-content, #warehouse-print-content * {
                visibility: visible !important;
              }
              #warehouse-print-content {
                position: fixed !important;
                left: 0 !important;
                top: 0 !important;
                width: 100% !important;
                margin: 0 !important;
                padding: 15mm 15mm !important;
                box-shadow: none !important;
                background: #ffffff !important;
                color: #0f172a !important;
              }
              #warehouse-print-content .ant-table,
              #warehouse-print-content .ant-table-container,
              #warehouse-print-content .ant-table-thead > tr > th,
              #warehouse-print-content .ant-table-tbody > tr > td,
              #warehouse-print-content .ant-table-summary > tr > td {
                background: #ffffff !important;
                color: #0f172a !important;
                border-color: #cbd5e1 !important;
              }
              .ant-modal-close, .ant-modal-footer, .ant-modal-header, .ant-modal-mask {
                display: none !important;
              }
              @page {
                size: A4 portrait;
                margin: 10mm;
              }
            }
          `
        }} />

        {/* Company Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #059669', paddingBottom: 14 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <div style={{ width: 28, height: 28, borderRadius: 6, backgroundColor: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800 }}>
                SF
              </div>
              <span style={{ fontSize: 18, fontWeight: 800, color: '#065f46', letterSpacing: '-0.3px' }}>
                {getStoreSettings().storeName} - STOCKFLOW
              </span>
            </div>
            <div style={{ fontSize: 11.5, color: '#475569' }}>
              Địa chỉ: {getStoreSettings().address}
            </div>
            <div style={{ fontSize: 11.5, color: '#475569' }}>
              Hotline: {getStoreSettings().hotline}  |  Email: {getStoreSettings().email}
            </div>
          </div>

          <div style={{ textAlign: 'right', minWidth: 160 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
              Mẫu số: 01-VT/SF
            </div>
            <div style={{ fontSize: 10.5, color: '#94a3b8' }}>
              (Ban hành theo TT 200/2014/TT-BTC)
            </div>
            <div style={{ marginTop: 6, fontSize: 13, fontWeight: 800, color: '#059669' }}>
              Số: #{documentCode}
            </div>
          </div>
        </div>

        {/* Title */}
        <div style={{ textAlign: 'center', margin: '20px 0 16px 0' }}>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#0f172a', letterSpacing: '0.04em' }}>
            {docTitle}
          </h1>
          <div style={{ fontSize: 12, fontStyle: 'italic', color: '#64748b', marginTop: 4 }}>
            Ngày {dayjs(documentDate).format('DD')} tháng {dayjs(documentDate).format('MM')} năm {dayjs(documentDate).format('YYYY')}
          </div>
        </div>

        {/* Meta Info */}
        <div style={{ backgroundColor: '#f8fafc', padding: '12px 16px', borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: 18, fontSize: 12.5 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 24px' }}>
            <div>
              <span style={{ color: '#64748b' }}>{partnerLabel}: </span>
              <strong style={{ color: '#0f172a' }}>{partnerName}</strong>
            </div>
            <div>
              <span style={{ color: '#64748b' }}>Số điện thoại: </span>
              <strong>{partnerPhone || 'Không có'}</strong>
            </div>
            <div>
              <span style={{ color: '#64748b' }}>Địa điểm kho: </span>
              <span>{warehouseName}</span>
            </div>
            <div>
              <span style={{ color: '#64748b' }}>Địa chỉ đối tác: </span>
              <span>{partnerAddress || 'Theo đơn đặt hàng'}</span>
            </div>
            <div style={{ gridColumn: 'span 2' }}>
              <span style={{ color: '#64748b' }}>Lý do {isInbound ? 'nhập' : 'xuất'} kho: </span>
              <span>{reason || defaultReason}</span>
            </div>
          </div>
        </div>

        {/* Table */}
        <Table
          dataSource={items}
          columns={columns}
          rowKey={(r, i) => String(r.id ?? r.sku ?? i ?? 0)}
          pagination={false}
          size="small"
          bordered
          scroll={{ x: 'max-content' }}
          summary={() => {
            const totalQty = items.reduce((acc, curr) => acc + curr.quantityActual, 0);
            return (
              <Table.Summary.Row style={{ backgroundColor: '#f8fafc', color: '#0f172a', fontWeight: 700 }}>
                <Table.Summary.Cell index={0} colSpan={4} align="center">
                  CỘNG TIỀN HÀNG
                </Table.Summary.Cell>
                <Table.Summary.Cell index={1} align="right">
                  {totalQty.toLocaleString()}
                </Table.Summary.Cell>
                <Table.Summary.Cell index={2} />
                <Table.Summary.Cell index={3} align="right">
                  <span style={{ fontSize: 14, color: '#059669' }}>
                    {subTotal.toLocaleString()} ₫
                  </span>
                </Table.Summary.Cell>
              </Table.Summary.Row>
            );
          }}
        />

        {/* Totals Breakdown if shipping or discounts present */}
        {(shippingFee > 0 || discountAmount > 0) && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
            <div style={{ minWidth: 260, fontSize: 12.5 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}>
                <span style={{ color: '#64748b' }}>Tiền hàng:</span>
                <strong>{subTotal.toLocaleString()} ₫</strong>
              </div>
              {shippingFee > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}>
                  <span style={{ color: '#64748b' }}>Phí vận chuyển:</span>
                  <span>+{shippingFee.toLocaleString()} ₫</span>
                </div>
              )}
              {discountAmount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0', color: '#ea580c' }}>
                  <span>Chiết khấu / Giảm giá:</span>
                  <span>-{discountAmount.toLocaleString()} ₫</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderTop: '1px solid #cbd5e1', fontWeight: 800, fontSize: 14 }}>
                <span>TỔNG THANH TOÁN:</span>
                <span style={{ color: '#059669' }}>{totalAmount.toLocaleString()} ₫</span>
              </div>
            </div>
          </div>
        )}

        {/* Amount in words */}
        <div style={{ marginTop: 14, padding: '8px 12px', backgroundColor: '#ecfdf5', borderRadius: 6, border: '1px solid #a7f3d0' }}>
          <span style={{ fontWeight: 600, color: '#065f46' }}>Tổng số tiền (viết bằng chữ): </span>
          <span style={{ fontStyle: 'italic', fontWeight: 700, color: '#065f46' }}>
            {docTienBangChu(totalAmount)}
          </span>
        </div>

        {/* 4 Signature Blocks */}
        <div style={{ marginTop: 32, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', textAlign: 'center', fontSize: 12 }}>
          <div>
            <div style={{ fontWeight: 700, color: '#0f172a' }}>Người Lập Phiếu</div>
            <div style={{ fontSize: 10.5, fontStyle: 'italic', color: '#94a3b8' }}>(Ký, họ tên)</div>
            <div style={{ height: 60 }} />
            <div style={{ fontWeight: 600 }}>{creatorName}</div>
          </div>

          <div>
            <div style={{ fontWeight: 700, color: '#0f172a' }}>{isInbound ? 'Người Giao Hàng' : 'Người Vận Chuyển'}</div>
            <div style={{ fontSize: 10.5, fontStyle: 'italic', color: '#94a3b8' }}>(Ký, họ tên)</div>
            <div style={{ height: 60 }} />
            <div style={{ fontWeight: 600 }}>{partnerName}</div>
          </div>

          <div>
            <div style={{ fontWeight: 700, color: '#0f172a' }}>Thủ Kho</div>
            <div style={{ fontSize: 10.5, fontStyle: 'italic', color: '#94a3b8' }}>(Ký, họ tên)</div>
            <div style={{ height: 60 }} />
            <div style={{ fontWeight: 600 }}>Thủ kho tiếp nhận</div>
          </div>

          <div>
            <div style={{ fontWeight: 700, color: '#0f172a' }}>Kế Toán Trưởng / Giám Đốc</div>
            <div style={{ fontSize: 10.5, fontStyle: 'italic', color: '#94a3b8' }}>(Ký, đóng dấu)</div>
            <div style={{ height: 60 }} />
            <div style={{ fontWeight: 600 }}>Ban Giám Đốc</div>
          </div>
        </div>

        <div style={{ marginTop: 24, textAlign: 'center', fontSize: 10, color: '#94a3b8', fontStyle: 'italic' }}>
          Chứng từ được kết xuất tự động từ Hệ thống Quản trị Kho StockFlow - Ngày in: {dayjs().format('DD/MM/YYYY HH:mm')}
        </div>
      </div>
    </Modal>
  );
};

export default WarehouseDocumentPrintModal;
