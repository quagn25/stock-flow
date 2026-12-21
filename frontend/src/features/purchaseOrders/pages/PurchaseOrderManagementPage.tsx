import React, { useEffect, useState } from 'react';
import { Card, Button, Typography } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppSelector } from '../../../store/hooks';
import { useGetLowStockAlertsQuery } from '../../inventory/inventoryApi';
import PurchaseOrderList from '../components/PurchaseOrderList';
import PurchaseOrderForm from '../components/PurchaseOrderForm';
import type { PurchaseOrderDto } from '../types';

const { Title } = Typography;

export const PurchaseOrderManagementPage: React.FC = () => {
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [editingPO, setEditingPO] = useState<PurchaseOrderDto | null>(null);
  const [prefillItems, setPrefillItems] = useState<Array<{ productId: number; quantity: number; unitCost: number }> | undefined>(undefined);

  const location = useLocation();
  const navigate = useNavigate();
  const shouldPrefill = Boolean((location.state as { prefillLowStock?: boolean } | null)?.prefillLowStock);
  const { data: lowStockData } = useGetLowStockAlertsQuery(
    { pageNumber: 1, pageSize: 50 },
    { skip: !shouldPrefill }
  );

  const { user } = useAppSelector((state) => state.auth);
  const isAdmin = user?.roles?.includes('Admin') ?? false;
  // Admin và Staff đều được tạo nháp PO; chỉ Admin được sửa/duyệt/nhận/hủy
  const canCreateDraft = isAdmin || (user?.roles?.includes('Staff') ?? false);

  useEffect(() => {
    if (!shouldPrefill || !canCreateDraft || !lowStockData) return;
    const suggested = (lowStockData.items || []).map((item) => ({
      productId: item.productId,
      quantity: Math.max(1, item.minimumStock * 2 - item.quantity),
      unitCost: 0,
    }));
    setEditingPO(null);
    setPrefillItems(suggested);
    setIsFormVisible(true);
    navigate(location.pathname, { replace: true, state: null });
  }, [shouldPrefill, canCreateDraft, lowStockData, navigate, location.pathname]);

  const handleAddClick = () => {
    setEditingPO(null);
    setPrefillItems(undefined);
    setIsFormVisible(true);
  };

  const handleEditClick = (po: PurchaseOrderDto) => {
    setEditingPO(po);
    setPrefillItems(undefined);
    setIsFormVisible(true);
  };

  const handleFormCancel = () => {
    setIsFormVisible(false);
    setEditingPO(null);
    setPrefillItems(undefined);
  };

  return (
    <div>
      <Card 
        title={<Title level={4} style={{ margin: 0 }}>Quản lý Nhập hàng (Purchase Orders)</Title>}
        extra={
          canCreateDraft && (
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAddClick}>
              Tạo đơn nhập hàng
            </Button>
          )
        }
      >
        <PurchaseOrderList 
          onEdit={handleEditClick} 
          canEdit={isAdmin} 
        />
      </Card>

      <PurchaseOrderForm 
        visible={isFormVisible} 
        onCancel={handleFormCancel} 
        editingPO={editingPO} 
        canEdit={isAdmin}
        initialItems={prefillItems}
      />
    </div>
  );
};

export default PurchaseOrderManagementPage;
