import React, { useState } from 'react';
import { Card, Button, Typography } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useAppSelector } from '../../store/hooks';
import SupplierList from '../../features/suppliers/components/SupplierList';
import SupplierForm from '../../features/suppliers/components/SupplierForm';
import type { SupplierDto } from '../../features/suppliers/types';

const { Title } = Typography;

const SupplierManagementPage: React.FC = () => {
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<SupplierDto | null>(null);

  const { user } = useAppSelector((state) => state.auth);
  // Cả Admin và Staff đều có quyền thao tác với nhà cung cấp
  const canEdit = user?.roles?.includes('Admin') || user?.roles?.includes('Staff');

  const handleAddClick = () => {
    setEditingSupplier(null);
    setIsFormVisible(true);
  };

  const handleEditClick = (supplier: SupplierDto) => {
    setEditingSupplier(supplier);
    setIsFormVisible(true);
  };

  const handleFormCancel = () => {
    setIsFormVisible(false);
    setEditingSupplier(null);
  };

  return (
    <div style={{ padding: '24px' }}>
      <Card 
        title={<Title level={4} style={{ margin: 0 }}>Quản lý Nhà cung cấp (Suppliers)</Title>}
        extra={
          canEdit && (
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAddClick}>
              Thêm nhà cung cấp
            </Button>
          )
        }
      >
        <SupplierList 
          onEdit={handleEditClick} 
          canEdit={canEdit} 
        />
      </Card>

      {canEdit && (
        <SupplierForm 
          visible={isFormVisible} 
          onCancel={handleFormCancel} 
          editingSupplier={editingSupplier} 
        />
      )}
    </div>
  );
};

export default SupplierManagementPage;
