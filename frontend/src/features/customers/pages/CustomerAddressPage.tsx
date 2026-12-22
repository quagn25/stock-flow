import React from 'react';
import { Alert } from 'antd';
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
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16, borderRadius: 8 }}
        message="Tất cả địa chỉ đã lưu (mặc định và địa chỉ phụ) được tự động liên kết và có thể chọn trực tiếp khi thanh toán đơn hàng."
      />
      <AddressList />
    </CustomerAccountFrame>
  );
};

export default CustomerAddressPage;
