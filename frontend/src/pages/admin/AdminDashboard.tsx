import React from 'react';
import { Typography } from 'antd';

const { Title } = Typography;

const AdminDashboard: React.FC = () => {
  return (
    <div>
      <Title level={2}>Admin Dashboard</Title>
      <p>Khu vực dành riêng cho Quản trị viên (Admin).</p>
    </div>
  );
};

export default AdminDashboard;
