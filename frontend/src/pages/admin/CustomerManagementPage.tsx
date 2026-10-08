import React from 'react';
import { Typography } from 'antd';
import CustomerTable from '../../features/customers/components/CustomerTable';

const { Title } = Typography;

const CustomerManagementPage: React.FC = () => {
  return (
    <div>
      <Title level={2}>Quản lý Khách hàng</Title>
      <CustomerTable />
    </div>
  );
};

export default CustomerManagementPage;
