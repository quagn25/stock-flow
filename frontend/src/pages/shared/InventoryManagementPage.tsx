import React from 'react';
import { Typography, Row, Col } from 'antd';
import { InventoryList } from '../../features/inventory/components/InventoryList';
import { LowStockAlert } from '../../features/inventory/components/LowStockAlert';

const { Title } = Typography;

export const InventoryManagementPage: React.FC = () => {
  return (
    <div style={{ padding: '24px' }}>
      <Row justify="space-between" align="middle" style={{ marginBottom: '24px' }}>
        <Col>
          <Title level={2} style={{ margin: 0 }}>Quản lý kho</Title>
        </Col>
      </Row>

      <Row gutter={[24, 24]}>
        <Col xs={24} lg={18}>
          <div style={{ background: '#fff', padding: '24px', borderRadius: '8px' }}>
            <InventoryList />
          </div>
        </Col>
        <Col xs={24} lg={6}>
          <LowStockAlert />
        </Col>
      </Row>
    </div>
  );
};
