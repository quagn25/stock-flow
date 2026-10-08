import React from 'react';
import { useParams } from 'react-router-dom';
import CustomerDetail from '../../features/customers/components/CustomerDetail';

const CustomerDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  if (!id) return <div>Invalid ID</div>;

  return (
    <div>
      <CustomerDetail id={parseInt(id, 10)} />
    </div>
  );
};

export default CustomerDetailPage;
