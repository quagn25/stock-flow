import React, { useState } from 'react';
import { Table, Button, Space, Input, Switch, Typography, Badge, Dropdown } from 'antd';
import type { MenuProps } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { SearchOutlined, MoreOutlined } from '@ant-design/icons';
import { useGetInventoryListQuery } from '../inventoryApi';
import { useAppSelector } from '../../../store/hooks';
import type { InventoryDto } from '../types';
import { InventoryDetailDrawer } from './InventoryDetailDrawer';
import { AdjustmentForm } from './AdjustmentForm';
import { ManualIssueForm } from './ManualIssueForm';
import { StocktakeForm } from './StocktakeForm';
import dayjs from 'dayjs';

const { Text } = Typography;

export const InventoryList: React.FC = () => {
  const { user } = useAppSelector((state) => state.auth);
  const isAdmin = user?.roles?.includes('Admin') ?? false;
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [onlyLowStock, setOnlyLowStock] = useState<boolean>(false);

  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<InventoryDto | null>(null);
  
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [adjustmentVisible, setAdjustmentVisible] = useState(false);
  const [issueVisible, setIssueVisible] = useState(false);
  const [stocktakeVisible, setStocktakeVisible] = useState(false);

  const { data, isLoading, isFetching } = useGetInventoryListQuery({
    pageNumber: page,
    pageSize,
    searchTerm,
    onlyLowStock,
  });

  const getDropdownMenu = (record: InventoryDto): MenuProps => ({
    items: [
      {
        key: 'detail',
        label: 'Xem chi tiết & Lịch sử',
        onClick: () => {
          setSelectedProductId(record.productId);
          setDrawerVisible(true);
        },
      },
      ...(isAdmin
        ? [
            {
              key: 'adjust',
              label: 'Điều chỉnh tồn',
              onClick: () => {
                setSelectedProduct(record);
                setAdjustmentVisible(true);
              },
            },
          ]
        : []),
      {
        key: 'issue',
        label: 'Xuất kho thủ công',
        onClick: () => {
          setSelectedProduct(record);
          setIssueVisible(true);
        },
        disabled: record.quantity === 0,
      },
      {
        key: 'stocktake',
        label: 'Kiểm kê',
        onClick: () => {
          setSelectedProduct(record);
          setStocktakeVisible(true);
        },
      },
    ],
  });

  const columns: ColumnsType<InventoryDto> = [
    {
      title: 'Sản phẩm',
      key: 'product',
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Text strong>{record.productName}</Text>
          <Text type="secondary" style={{ fontSize: '12px' }}>{record.productSKU || record.sku}</Text>
        </Space>
      ),
    },
    {
      title: 'Tồn kho',
      dataIndex: 'quantity',
      key: 'quantity',
      align: 'right',
      render: (val: number, record) => (
        <Text strong type={record.quantity === 0 ? 'danger' : record.isLowStock ? 'warning' : undefined}>
          {val}
        </Text>
      ),
    },
    {
      title: 'Trạng thái',
      key: 'status',
      render: (_, record) => {
        if (record.quantity === 0) return <Badge status="error" text="Hết hàng" />;
        if (record.isLowStock) return <Badge status="warning" text="Sắp hết" />;
        return <Badge status="success" text="Còn hàng" />;
      },
    },
    {
      title: 'Cập nhật lần cuối',
      dataIndex: 'lastUpdatedAt',
      key: 'lastUpdatedAt',
      render: (val: string | null) => val ? dayjs(val).format('DD/MM/YYYY HH:mm') : '-',
    },
    {
      title: 'Thao tác',
      key: 'action',
      align: 'center',
      render: (_, record) => (
        <Dropdown menu={getDropdownMenu(record)} trigger={['click']}>
          <Button type="text" icon={<MoreOutlined />} />
        </Dropdown>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <Space>
          <Input
            placeholder="Tìm theo SKU hoặc tên SP..."
            allowClear
            prefix={<SearchOutlined />}
            onChange={(e) => {
              if (e.target.value === '') {
                setSearchTerm('');
                setPage(1);
              }
            }}
            onPressEnter={(e) => {
              setSearchTerm(e.currentTarget.value);
              setPage(1);
            }}
            onBlur={(e) => {
              if (e.currentTarget.value !== searchTerm) {
                setSearchTerm(e.currentTarget.value);
                setPage(1);
              }
            }}
            style={{ width: '100%', maxWidth: 300 }}
          />
          <Space>
            <Switch
              checked={onlyLowStock}
              onChange={(checked) => {
                setOnlyLowStock(checked);
                setPage(1);
              }}
            />
            <Text>Chỉ hiện sắp hết hàng</Text>
          </Space>
        </Space>
      </div>

      <Table
        columns={columns}
        dataSource={data?.items}
        rowKey="productId"
        loading={isLoading || isFetching}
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

      <InventoryDetailDrawer
        productId={selectedProductId}
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      {selectedProduct && (
        <>
          {isAdmin && (
            <AdjustmentForm
              productId={selectedProduct.productId}
              productName={selectedProduct.productName}
              currentQuantity={selectedProduct.quantity}
              visible={adjustmentVisible}
              onClose={() => setAdjustmentVisible(false)}
            />
          )}
          <ManualIssueForm
            productId={selectedProduct.productId}
            productName={selectedProduct.productName}
            currentQuantity={selectedProduct.quantity}
            visible={issueVisible}
            onClose={() => setIssueVisible(false)}
          />
          <StocktakeForm
            productId={selectedProduct.productId}
            productName={selectedProduct.productName}
            currentQuantity={selectedProduct.quantity}
            visible={stocktakeVisible}
            onClose={() => setStocktakeVisible(false)}
          />
        </>
      )}
    </div>
  );
};
