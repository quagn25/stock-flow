import React from 'react';
import { Typography } from 'antd';

const { Title } = Typography;

export const StaffDashboard: React.FC = () => {
  return (
    <div style={{ padding: '24px' }}>
      <Title level={2}>Staff Dashboard</Title>
      <p>Khu vực dành riêng cho Nhân viên (Staff).</p>
    </div>
  );
};

export default StaffDashboard;
