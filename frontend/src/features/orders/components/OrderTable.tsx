import React from 'react';
import { Table, Button } from 'antd';
import type { ColumnsType, TablePaginationConfig, FilterValue, SorterResult } from 'antd/es/table/interface';
import type { OrderDto } from '../types';
import OrderStatusTag from './OrderStatusTag';
import PaymentStatusTag from './PaymentStatusTag';
import PaymentMethodTag from '../../payments/components/PaymentMethodTag';
import OrderActions from './OrderActions';

interface Props {
  orders: OrderDto[];
  loading: boolean;
  pagination: TablePaginationConfig;
  onChange: (pagination: TablePaginationConfig, filters: Record<string, FilterValue | null>, sorter: SorterResult<OrderDto> | SorterResult<OrderDto>[]) => void;
  onViewDetail: (order: OrderDto) => void;
}

const OrderTable: React.FC<Props> = ({ orders, loading, pagination, onChange, onViewDetail }) => {
  const columns: ColumnsType<OrderDto> = [
    {
      title: 'Mã đơn hàng',
      dataIndex: 'orderCode',
      key: 'orderCode',
    },
    {
      title: 'Khách hàng',
      dataIndex: 'customerName',
      key: 'customerName',
    },
    {
      title: 'SĐT nhận',
      dataIndex: 'recipientPhone',
      key: 'recipientPhone',
    },
    {
      title: 'Tổng tiền',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      render: (val: number) => val.toLocaleString('vi-VN') + ' đ',
      sorter: true,
    },
    {
      title: 'Thanh toán',
      key: 'payment',
      render: (_, record) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <PaymentMethodTag method={record.payment?.method} />
          <PaymentStatusTag status={record.payment?.status} />
        </div>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => <OrderStatusTag status={status} />,
      sorter: true,
    },
    {
      title: 'Vận chuyển',
      key: 'shipping',
      render: (_, record) =>
        record.carrierName || record.trackingCode ? (
          <div>
            <div style={{ fontSize: 12, fontWeight: 600 }}>{record.carrierName || 'Vận chuyển'}</div>
            {record.trackingCode && (
              <span style={{ fontSize: 11, color: '#2563eb', fontFamily: 'monospace' }}>
                {record.trackingCode}
              </span>
            )}
          </div>
        ) : (
          <span style={{ fontSize: 11, color: '#94a3b8' }}>Chưa gán</span>
        ),
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => new Date(date).toLocaleString('vi-VN'),
      sorter: true,
    },
    {
      title: 'Hành động',
      key: 'actions',
      render: (_, record) => (
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Button size="small" onClick={() => onViewDetail(record)}>
            Chi tiết
          </Button>
          <OrderActions order={record} />
        </div>
      ),
    },
  ];

  return (
    <Table
      columns={columns}
      dataSource={orders}
      rowKey="id"
      loading={loading}
      pagination={pagination}
      onChange={onChange}
      scroll={{ x: 'max-content' }}
    />
  );
};

export default OrderTable;
