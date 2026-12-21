import React from 'react';
import { Card, List, Typography, Badge, Spin, Alert } from 'antd';
import { useGetLowStockAlertsQuery } from '../inventoryApi';

const { Text } = Typography;

export const LowStockAlert: React.FC = () => {
  const { data, isLoading, error } = useGetLowStockAlertsQuery({ pageNumber: 1, pageSize: 5 });

  if (isLoading) {
    return <Spin />;
  }

  if (error) {
    return <Alert type="error" message="Lỗi khi tải cảnh báo tồn kho" />;
  }

  const items = data?.items || [];

  if (items.length === 0) {
    return (
      <Card title="Cảnh báo tồn kho" size="small">
        <Text type="secondary">Không có sản phẩm nào sắp hết hàng.</Text>
      </Card>
    );
  }

  return (
    <Card title={<><Badge status="warning" /> Cảnh báo tồn kho</>} size="small">
      <List
        size="small"
        dataSource={items}
        renderItem={(item) => (
          <List.Item>
            <List.Item.Meta
              title={item.productName}
              description={`SKU: ${item.productSKU || item.sku || '-'} | Tồn: ${item.quantity} | Min: ${item.minimumStock}`}
            />
          </List.Item>
        )}
      />
    </Card>
  );
};
