import React from 'react';
import { Typography } from 'antd';

const { Title } = Typography;

const StaffDashboard: React.FC = () => {
  return (
    <div>
      <Title level={2}>Staff Dashboard</Title>
      <p>Khu vực dành riêng cho Nhân viên (Staff).</p>
    </div>
  );
};

export default StaffDashboard;
