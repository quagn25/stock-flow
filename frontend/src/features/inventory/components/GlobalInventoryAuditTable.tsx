import React, { useState } from 'react';
import {
  Card,
  Table,
  Tag,
  DatePicker,
  Select,
  Input,
  Typography,
  Tooltip,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  SearchOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  UserOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useGetInventoryTransactionsQuery } from '../inventoryApi';
import type { InventoryTransactionDto } from '../types';
import { useTheme } from '../../../context/ThemeContext';

const { RangePicker } = DatePicker;
const { Text } = Typography;

export const GlobalInventoryAuditTable: React.FC = () => {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string | undefined>(undefined);
  const [dateRange, setDateRange] = useState<[string, string] | undefined>(undefined);
  const { isDark } = useTheme();

  const { data, isLoading, isFetching } = useGetInventoryTransactionsQuery({
    pageNumber: page,
    pageSize,
    search: searchTerm || undefined,
    type: selectedType,
    fromDate: dateRange?.[0],
    toDate: dateRange?.[1],
  });

  const getTransactionTypeTag = (type: string | number) => {
    const typeStr = String(type);
    switch (typeStr) {
      case 'Import':
      case '1':
        return <Tag color="green">Nhập kho (PO)</Tag>;
      case 'Sale':
      case '2':
        return <Tag color="blue">Xuất bán hàng</Tag>;
      case 'Return':
      case '3':
        return <Tag color="geekblue">Khách trả hàng</Tag>;
      case 'AdjustmentIn':
      case '4':
        return <Tag color="purple">Kiểm kê (+ Thừa)</Tag>;
      case 'AdjustmentOut':
      case '5':
        return <Tag color="orange">Kiểm kê (- Thiếu)</Tag>;
      case 'OrderCancellationRestock':
      case '6':
        return <Tag color="cyan">Hoàn tồn hủy đơn</Tag>;
      case 'ManualIssue':
      case '7':
        return <Tag color="red">Xuất hủy / Hao hụt</Tag>;
      default:
        return <Tag color="default">{typeStr}</Tag>;
    }
  };

  const columns: ColumnsType<InventoryTransactionDto> = [
    {
      title: 'Mã GD / Thời gian',
      key: 'time',
      width: 175,
      render: (_, record) => (
        <div>
          <Text strong style={{ fontSize: '13px' }}>
            #{record.id}
          </Text>
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px' }}>
            {dayjs(record.createdAt).format('DD/MM/YYYY HH:mm:ss')}
          </div>
        </div>
      ),
    },
    {
      title: 'Sản phẩm & SKU',
      key: 'product',
      width: 250,
      render: (_, record) => {
        const skuCode = record.productSKU || record.sku;
        return (
          <div>
            <Text strong style={{ fontSize: '13px', display: 'block' }}>
              {record.productName || `Sản phẩm #${record.productId}`}
            </Text>
            {skuCode && (
              <Tag color="default" style={{ fontSize: '11px', marginTop: '2px' }}>
                SKU: {skuCode}
              </Tag>
            )}
          </div>
        );
      },
    },
    {
      title: 'Loại nghiệp vụ',
      dataIndex: 'type',
      key: 'type',
      width: 160,
      render: (type) => getTransactionTypeTag(type),
    },
    {
      title: 'Biến động',
      dataIndex: 'quantityChange',
      key: 'quantityChange',
      width: 130,
      align: 'right',
      render: (val: number) => {
        const isPositive = val > 0;
        return (
          <span
            style={{
              color: isPositive ? '#16a34a' : '#dc2626',
              fontWeight: 700,
              fontSize: '14px',
            }}
          >
            {isPositive ? <ArrowUpOutlined style={{ fontSize: 11 }} /> : <ArrowDownOutlined style={{ fontSize: 11 }} />}
            {' '}
            {isPositive ? `+${val.toLocaleString('vi-VN')}` : val.toLocaleString('vi-VN')}
          </span>
        );
      },
    },
    {
      title: 'Tồn sau GD',
      dataIndex: 'quantityAfter',
      key: 'quantityAfter',
      width: 120,
      align: 'right',
      render: (val: number) => (
        <Tag color={val <= 5 ? 'volcano' : 'blue'} style={{ fontWeight: 600, fontSize: '12.5px' }}>
          {val.toLocaleString('vi-VN')}
        </Tag>
      ),
    },
    {
      title: 'Chứng từ',
      key: 'reference',
      width: 150,
      render: (_, record) => {
        if (record.orderId) {
          return (
            <Tooltip title={`Đơn hàng bán lẻ #${record.orderId}`}>
              <Tag color="processing" style={{ fontWeight: 500 }}>
                Đơn #{record.orderId}
              </Tag>
            </Tooltip>
          );
        }
        if (record.purchaseOrderId) {
          return (
            <Tooltip title={`Đơn nhập kho NCC #${record.purchaseOrderId}`}>
              <Tag color="success" style={{ fontWeight: 500 }}>
                PO #{record.purchaseOrderId}
              </Tag>
            </Tooltip>
          );
        }
        return <Text type="secondary" style={{ fontSize: '12px' }}>Kiểm kê / Thủ công</Text>;
      },
    },
    {
      title: 'Người thực hiện & Ghi chú',
      key: 'authorAndNote',
      render: (_, record) => {
        const userName = record.createdByUserName || record.createdByUserFullName || 'Hệ thống';
        return (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12.5px' }}>
              <UserOutlined style={{ color: '#0D9468', fontSize: '12px' }} />
              <Text strong>{userName}</Text>
            </div>
            {record.note && (
              <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px', fontStyle: 'italic' }}>
                "{record.note}"
              </div>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div>
      {/* Bộ lọc thanh công cụ */}
      <Card
        size="small"
        style={{
          marginBottom: 16,
          borderRadius: '10px',
          background: isDark ? '#141414' : '#fafafa',
          border: isDark ? '1px solid #303030' : '1px solid #f0f0f0',
        }}
      >
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <Input
            placeholder="Tìm theo tên sản phẩm, SKU, ghi chú..."
            prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            style={{ width: 280 }}
            allowClear
          />

          <Select
            placeholder="Loại nghiệp vụ"
            value={selectedType}
            onChange={(val) => {
              setSelectedType(val);
              setPage(1);
            }}
            style={{ width: 190 }}
            allowClear
          >
            <Select.Option value="Import">Nhập kho (PO)</Select.Option>
            <Select.Option value="Sale">Xuất bán hàng</Select.Option>
            <Select.Option value="OrderCancellationRestock">Hoàn tồn hủy đơn</Select.Option>
            <Select.Option value="ManualIssue">Xuất hủy / Hao hụt</Select.Option>
            <Select.Option value="AdjustmentIn">Kiểm kê (+ Thừa)</Select.Option>
            <Select.Option value="AdjustmentOut">Kiểm kê (- Thiếu)</Select.Option>
          </Select>

          <RangePicker
            placeholder={['Từ ngày', 'Đến ngày']}
            onChange={(dates) => {
              if (dates && dates[0] && dates[1]) {
                setDateRange([
                  dates[0].startOf('day').toISOString(),
                  dates[1].endOf('day').toISOString(),
                ]);
              } else {
                setDateRange(undefined);
              }
              setPage(1);
            }}
            style={{ width: 260 }}
          />
        </div>
      </Card>

      {/* Bảng nhật ký */}
      <Table<InventoryTransactionDto>
        rowKey="id"
        columns={columns}
        dataSource={data?.items || []}
        loading={isLoading || isFetching}
        scroll={{ x: 'max-content' }}
        pagination={{
          current: page,
          pageSize,
          total: data?.totalCount || 0,
          showSizeChanger: true,
          pageSizeOptions: ['15', '30', '50', '100'],
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
          showTotal: (total) => `Tổng số ${total} giao dịch kho`,
        }}
      />
    </div>
  );
};

export default GlobalInventoryAuditTable;
