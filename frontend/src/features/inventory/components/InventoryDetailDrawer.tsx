import React from 'react';
import { Drawer, Descriptions, Spin, Alert, Typography, Badge, Tabs } from 'antd';
import { useGetInventoryDetailQuery } from '../inventoryApi';
import { InventoryTransactionList } from './InventoryTransactionList';

const { Title, Text } = Typography;

interface InventoryDetailDrawerProps {
  productId: number | null;
  visible: boolean;
  onClose: () => void;
}

export const InventoryDetailDrawer: React.FC<InventoryDetailDrawerProps> = ({
  productId,
  visible,
  onClose,
}) => {
  const { data, isLoading, error } = useGetInventoryDetailQuery(productId as number, {
    skip: !visible || !productId,
  });

  return (
    <Drawer
      title="Chi tiết tồn kho"
      placement="right"
      width={700}
      onClose={onClose}
      open={visible}
    >
      {isLoading && <Spin />}
      {error && <Alert type="error" message="Không thể tải dữ liệu chi tiết tồn kho." />}
      {data && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div>
            <Title level={4}>{data.productName}</Title>
            <Text type="secondary">SKU: {data.productSKU || data.sku || '-'}</Text>
          </div>

          <Descriptions bordered size="small" column={2}>
            {data.categoryName && (
              <Descriptions.Item label="Danh mục">{data.categoryName}</Descriptions.Item>
            )}
            <Descriptions.Item label="Trạng thái">
              {data.quantity === 0 ? (
                <Badge status="error" text="Hết hàng" />
              ) : data.isLowStock ? (
                <Badge status="warning" text="Sắp hết hàng" />
              ) : (
                <Badge status="success" text="Còn hàng" />
              )}
            </Descriptions.Item>
            <Descriptions.Item label="Tồn hiện tại">
              <Text strong style={{ fontSize: '16px' }}>{data.quantity}</Text>
            </Descriptions.Item>
            <Descriptions.Item label="Mức cảnh báo (Min)">
              {data.minimumStock}
            </Descriptions.Item>
          </Descriptions>

          <Tabs
            defaultActiveKey="transactions"
            items={[
              {
                key: 'transactions',
                label: 'Lịch sử giao dịch',
                children: <InventoryTransactionList productId={productId as number} />,
              },
            ]}
          />
        </div>
      )}
    </Drawer>
  );
};
