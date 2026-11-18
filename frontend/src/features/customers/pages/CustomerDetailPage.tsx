import React from 'react';
import { useParams } from 'react-router-dom';
import CustomerDetail from '../components/CustomerDetail';

export const CustomerDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  if (!id) return <div style={{ padding: '24px' }}>Mã khách hàng không hợp lệ.</div>;

  return (
    <div style={{ padding: '24px' }}>
      <CustomerDetail id={parseInt(id, 10)} />
    </div>
  );
};

export default CustomerDetailPage;
