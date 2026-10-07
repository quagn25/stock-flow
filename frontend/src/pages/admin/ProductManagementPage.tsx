import React, { useState } from 'react';
import { Card, Button, Typography } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useAppSelector } from '../../store/hooks';
import ProductList from '../../features/products/components/ProductList';
import ProductForm from '../../features/products/components/ProductForm';
import type { ProductDto } from '../../features/products/types';

const { Title } = Typography;

const ProductManagementPage: React.FC = () => {
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductDto | null>(null);

  // Lấy role từ Redux để phân quyền UI (Staff không được quyền Edit/Create nếu không có quyền, ở đây tạm set quyền theo rule)
  // Trong yêu cầu của domain rules, Staff có thể thao tác Product, nhưng để an toàn ta kiểm tra quyền.
  // Tuy nhiên api của ta cho phép cả Admin và Staff thao tác sản phẩm (ProductsController: [Authorize(Roles = "Admin,Staff")] )
  // Do đó, cả Admin và Staff đều có quyền sửa/thêm.
  const { user } = useAppSelector((state) => state.auth);
  const canEdit = user?.roles?.includes('Admin') || user?.roles?.includes('Staff');

  const handleAddClick = () => {
    setEditingProduct(null);
    setIsFormVisible(true);
  };

  const handleEditClick = (product: ProductDto) => {
    setEditingProduct(product);
    setIsFormVisible(true);
  };

  const handleFormCancel = () => {
    setIsFormVisible(false);
    setEditingProduct(null);
  };

  return (
    <div style={{ padding: '24px' }}>
      <Card 
        title={<Title level={4} style={{ margin: 0 }}>Quản lý Sản phẩm (Products)</Title>}
        extra={
          canEdit && (
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAddClick}>
              Thêm sản phẩm
            </Button>
          )
        }
      >
        <ProductList 
          onEdit={handleEditClick} 
          canEdit={canEdit} 
        />
      </Card>

      {canEdit && (
        <ProductForm 
          visible={isFormVisible} 
          onCancel={handleFormCancel} 
          editingProduct={editingProduct} 
        />
      )}
    </div>
  );
};

export default ProductManagementPage;
