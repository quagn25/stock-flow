import React from 'react';
import ProfileForm from '../components/ProfileForm';
import { CustomerAccountFrame } from '../components/CustomerAccountFrame';

export const CustomerProfilePage: React.FC = () => {
  return (
    <CustomerAccountFrame
      title="Thông Tin Cá Nhân"
      subtitle="Quản lý họ tên, số điện thoại và thông tin liên hệ của bạn tại Vegist"
    >
      <ProfileForm />
    </CustomerAccountFrame>
  );
};

export default CustomerProfilePage;
