import React from 'react';
import { Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { OrderItemDto } from '../types';

interface Props {
  items: OrderItemDto[];
}

const OrderItemsTable: React.FC<Props> = ({ items }) => {
  const columns: ColumnsType<OrderItemDto> = [
    {
      title: 'Mã SP (SKU)',
      dataIndex: 'productSku',
      key: 'productSku',
    },
    {
      title: 'Tên sản phẩm',
      dataIndex: 'productName',
      key: 'productName',
    },
    {
      title: 'Đơn giá',
      dataIndex: 'unitPrice',
      key: 'unitPrice',
      render: (val: number) => val.toLocaleString('vi-VN') + ' đ',
    },
    {
      title: 'Số lượng',
      dataIndex: 'quantity',
      key: 'quantity',
    },
    {
      title: 'Thành tiền',
      dataIndex: 'subTotal',
      key: 'subTotal',
      render: (val: number) => val.toLocaleString('vi-VN') + ' đ',
    },
  ];

  return (
    <Table
      columns={columns}
      dataSource={items}
      rowKey="id"
      pagination={false}
      size="small"
      scroll={{ x: 'max-content' }}
    />
  );
};

export default OrderItemsTable;
