import React from 'react';
import { Typography } from 'antd';

const { Title } = Typography;

export const CustomerDashboard: React.FC = () => {
  return (
    <div style={{ padding: '24px' }}>
      <Title level={2}>Customer Dashboard</Title>
      <p>Khu vực dành riêng cho Khách hàng (Customer).</p>
    </div>
  );
};

export default CustomerDashboard;
