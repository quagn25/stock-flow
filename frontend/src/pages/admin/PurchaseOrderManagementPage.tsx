import React, { useState } from 'react';
import { Card, Button, Typography } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useAppSelector } from '../../store/hooks';
import PurchaseOrderList from '../../features/purchaseOrders/components/PurchaseOrderList';
import PurchaseOrderForm from '../../features/purchaseOrders/components/PurchaseOrderForm';
import type { PurchaseOrderDto } from '../../features/purchaseOrders/types';

const { Title } = Typography;

const PurchaseOrderManagementPage: React.FC = () => {
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [editingPO, setEditingPO] = useState<PurchaseOrderDto | null>(null);

  const { user } = useAppSelector((state) => state.auth);
  // Admin và Staff đều có quyền xem và tạo
  const canEdit = user?.roles?.includes('Admin') || user?.roles?.includes('Staff');

  const handleAddClick = () => {
    setEditingPO(null);
    setIsFormVisible(true);
  };

  const handleEditClick = (po: PurchaseOrderDto) => {
    setEditingPO(po);
    setIsFormVisible(true);
  };

  const handleFormCancel = () => {
    setIsFormVisible(false);
    setEditingPO(null);
  };

  return (
    <div style={{ padding: '24px' }}>
      <Card 
        title={<Title level={4} style={{ margin: 0 }}>Quản lý Nhập hàng (Purchase Orders)</Title>}
        extra={
          canEdit && (
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAddClick}>
              Tạo đơn nhập hàng
            </Button>
          )
        }
      >
        <PurchaseOrderList 
          onEdit={handleEditClick} 
          canEdit={canEdit} 
        />
      </Card>

      <PurchaseOrderForm 
        visible={isFormVisible} 
        onCancel={handleFormCancel} 
        editingPO={editingPO} 
      />
    </div>
  );
};

export default PurchaseOrderManagementPage;
