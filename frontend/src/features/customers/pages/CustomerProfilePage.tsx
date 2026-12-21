import React from 'react';
import ProfileForm from '../components/ProfileForm';
import { CustomerAccountFrame } from '../components/CustomerAccountFrame';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';

export const CustomerProfilePage: React.FC = () => {
  useDocumentTitle('Hồ Sơ Cá Nhân');

  return (
    <CustomerAccountFrame
      title="Thông Tin Cá Nhân"
      subtitle="Quản lý họ tên, số điện thoại và thông tin liên hệ của bạn tại StockFlow"
    >
      <ProfileForm />
    </CustomerAccountFrame>
  );
};

export default CustomerProfilePage;
