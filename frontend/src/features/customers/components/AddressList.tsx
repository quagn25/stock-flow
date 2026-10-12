/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState } from 'react';
import { Button, Empty, message, Spin } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import {
  useGetMyAddressesQuery,
  useDeleteAddressMutation,
  useSetDefaultAddressMutation
} from '../customerApi';
import type { CustomerAddress } from '../types';
import AddressCard from './AddressCard';
import AddressForm from './AddressForm';

const AddressList: React.FC = () => {
  const { data: addresses, isLoading } = useGetMyAddressesQuery();
  const [deleteAddress, { isLoading: isDeleting }] = useDeleteAddressMutation();
  const [setDefaultAddress, { isLoading: isSettingDefault }] = useSetDefaultAddressMutation();

  const [isFormVisible, setIsFormVisible] = useState(false);
  const [editingAddress, setEditingAddress] = useState<CustomerAddress | null>(null);

  const handleAdd = () => {
    setEditingAddress(null);
    setIsFormVisible(true);
  };

  const handleEdit = (address: CustomerAddress) => {
    setEditingAddress(address);
    setIsFormVisible(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteAddress(id).unwrap();
      message.success('Đã xóa địa chỉ');
    } catch (error: any) {
      message.error(error?.data?.message || 'Xóa địa chỉ thất bại');
    }
  };

  const handleSetDefault = async (id: number) => {
    try {
      await setDefaultAddress(id).unwrap();
      message.success('Đã đặt làm địa chỉ mặc định');
    } catch (error: any) {
      message.error(error?.data?.message || 'Có lỗi xảy ra');
    }
  };

  if (isLoading) return <Spin size="large" style={{ display: 'block', margin: 'auto' }} />;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2>Sổ địa chỉ</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          Thêm địa chỉ mới
        </Button>
      </div>

      {!addresses || addresses.length === 0 ? (
        <Empty description="Bạn chưa có địa chỉ nào" />
      ) : (
        <div>
          {addresses.map(addr => (
            <AddressCard
              key={addr.id}
              address={addr}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onSetDefault={handleSetDefault}
              isDeleting={isDeleting}
              isSettingDefault={isSettingDefault}
            />
          ))}
        </div>
      )}

      <AddressForm
        visible={isFormVisible}
        onCancel={() => setIsFormVisible(false)}
        editingAddress={editingAddress}
      />
    </div>
  );
};

export default AddressList;
