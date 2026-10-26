import React from 'react';
import AddressList from '../components/AddressList';
import { CustomerAccountFrame } from '../components/CustomerAccountFrame';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';

export const CustomerAddressPage: React.FC = () => {
  useDocumentTitle('Sổ Địa Chỉ Giao Hàng');

  return (
    <CustomerAccountFrame
      title="Sổ Địa Chỉ Giao Hàng"
      subtitle="Danh sách các địa chỉ nhận rau củ và nông sản sạch thuận tiện cho bạn"
    >
      <AddressList />
    </CustomerAccountFrame>
  );
};

export default CustomerAddressPage;
