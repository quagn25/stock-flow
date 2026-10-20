import React from 'react';
import { Typography } from 'antd';
import CustomerTable from '../components/CustomerTable';

const { Title } = Typography;

export const CustomerManagementPage: React.FC = () => {
  return (
    <div style={{ padding: '24px' }}>
      <Title level={2} style={{ marginBottom: 24 }}>Quản lý Khách hàng</Title>
      <CustomerTable />
    </div>
  );
};

export default CustomerManagementPage;
