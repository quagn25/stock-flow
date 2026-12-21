import React, { useState } from 'react';
import { Table, Tag, DatePicker, Select, Space, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useGetInventoryTransactionsQuery } from '../inventoryApi';
import type { InventoryTransactionDto } from '../types';
import dayjs from 'dayjs';

const { RangePicker } = DatePicker;
const { Text } = Typography;

interface InventoryTransactionListProps {
  productId?: number;
}

export const InventoryTransactionList: React.FC<InventoryTransactionListProps> = ({ productId }) => {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [type, setType] = useState<string | undefined>(undefined);
  const [dateRange, setDateRange] = useState<[string, string] | undefined>(undefined);

  const { data, isLoading, isFetching } = useGetInventoryTransactionsQuery({
    pageNumber: page,
    pageSize,
    productId,
    type,
    fromDate: dateRange?.[0],
    toDate: dateRange?.[1],
  });

  const columns: ColumnsType<InventoryTransactionDto> = [
    {
      title: 'Mã GD',
      dataIndex: 'id',
      key: 'id',
      width: 80,
    },
    {
      title: 'Sản phẩm',
      key: 'product',
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Text strong>{record.productName}</Text>
          <Text type="secondary" style={{ fontSize: '12px' }}>{record.productSKU || record.sku}</Text>
        </Space>
      ),
      hidden: !!productId, // Hide if viewing within a specific product drawer
    },
    {
      title: 'Loại',
      dataIndex: 'type',
      key: 'type',
      render: (type: string | number) => {
        let color = 'default';
        let label = String(type);
        const typeStr = String(type);
        switch (typeStr) {
          case 'Import':
          case '1':
            color = 'blue';
            label = 'Nhập PO';
            break;
          case 'Sale':
          case '2':
            color = 'green';
            label = 'Bán hàng';
            break;
          case 'Return':
          case '3':
            color = 'purple';
            label = 'Khách trả hàng';
            break;
          case 'AdjustmentIn':
          case '4':
            color = 'geekblue';
            label = 'Kiểm kê (Tăng)';
            break;
          case 'AdjustmentOut':
          case '5':
            color = 'volcano';
            label = 'Kiểm kê (Giảm)';
            break;
          case 'OrderCancellationRestock':
          case '6':
            color = 'cyan';
            label = 'Hoàn hàng (Hủy đơn)';
            break;
          case 'ManualIssue':
          case '7':
            color = 'red';
            label = 'Xuất thủ công';
            break;
        }
        return <Tag color={color}>{label}</Tag>;
      }
    },
    {
      title: 'Thay đổi',
      dataIndex: 'quantityChange',
      key: 'quantityChange',
      render: (val: number) => (
        <Text type={val > 0 ? 'success' : val < 0 ? 'danger' : 'secondary'} strong>
          {val > 0 ? `+${val}` : val}
        </Text>
      ),
      align: 'right',
    },
    {
      title: 'Tồn sau GD',
      dataIndex: 'quantityAfter',
      key: 'quantityAfter',
      align: 'right',
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (val: string) => dayjs(val).format('DD/MM/YYYY HH:mm:ss'),
    },
    {
      title: 'Người thực hiện',
      key: 'createdByUserName',
      render: (_, record) => record.createdByUserName || record.createdByUserFullName || '-',
    },
    {
      title: 'Ghi chú / Tham chiếu',
      key: 'note',
      render: (_, record) => {
        if (record.orderId) return <Text>Đơn hàng #{record.orderId}</Text>;
        if (record.purchaseOrderId) return <Text>PO #{record.purchaseOrderId}</Text>;
        return <Text>{record.note}</Text>;
      }
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <Space wrap>
        <Select
          placeholder="Lọc theo loại giao dịch"
          allowClear
          style={{ width: 200 }}
          onChange={(val) => {
            setType(val);
            setPage(1);
          }}
          options={[
            { value: 'Import', label: 'Nhập hàng từ PO' },
            { value: 'Sale', label: 'Bán hàng (Trừ kho)' },
            { value: 'OrderCancellationRestock', label: 'Hoàn hàng do hủy đơn' },
            { value: 'ManualIssue', label: 'Xuất thủ công' },
            { value: 'AdjustmentIn', label: 'Điều chỉnh tăng / Kiểm kê' },
            { value: 'AdjustmentOut', label: 'Điều chỉnh giảm / Kiểm kê' },
          ]}
        />
        <RangePicker 
          onChange={(dates) => {
            if (dates && dates[0] && dates[1]) {
              setDateRange([dates[0].startOf('day').toISOString(), dates[1].endOf('day').toISOString()]);
            } else {
              setDateRange(undefined);
            }
            setPage(1);
          }}
        />
      </Space>

      <Table
        columns={columns.filter(c => !c.hidden)}
        dataSource={data?.items}
        rowKey="id"
        loading={isLoading || isFetching}
        size="small"
        pagination={{
          current: page,
          pageSize: pageSize,
          total: data?.totalCount,
          showSizeChanger: true,
          onChange: (p, s) => {
            setPage(p);
            setPageSize(s);
          }
        }}
        scroll={{ x: 'max-content' }}
      />
    </div>
  );
};
