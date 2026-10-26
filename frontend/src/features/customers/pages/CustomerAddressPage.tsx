import React from 'react';
import AddressList from '../components/AddressList';
import { CustomerAccountFrame } from '../components/CustomerAccountFrame';

export const CustomerAddressPage: React.FC = () => {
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
