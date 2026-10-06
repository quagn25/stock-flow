import React from 'react';
import { Typography } from 'antd';

const { Title } = Typography;

const CustomerDashboard: React.FC = () => {
  return (
    <div>
      <Title level={2}>Customer Dashboard</Title>
      <p>Khu vực dành riêng cho Khách hàng (Customer).</p>
    </div>
  );
};

export default CustomerDashboard;
