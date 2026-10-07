import React, { useState } from 'react';
import { Card, Button, Typography } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useAppSelector } from '../../store/hooks';
import CategoryList from '../../features/categories/components/CategoryList';
import CategoryForm from '../../features/categories/components/CategoryForm';
import type { CategoryDto } from '../../features/categories/types';

const { Title } = Typography;

const CategoryManagementPage: React.FC = () => {
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryDto | null>(null);

  // Lấy role từ Redux để phân quyền UI (Staff không được quyền Edit/Create)
  const { user } = useAppSelector((state) => state.auth);
  const isAdmin = user?.roles?.includes('Admin') ?? false;

  const handleAddClick = () => {
    setEditingCategory(null);
    setIsFormVisible(true);
  };

  const handleEditClick = (category: CategoryDto) => {
    setEditingCategory(category);
    setIsFormVisible(true);
  };

  const handleFormCancel = () => {
    setIsFormVisible(false);
    setEditingCategory(null);
  };

  return (
    <div style={{ padding: '24px' }}>
      <Card 
        title={<Title level={4} style={{ margin: 0 }}>Quản lý Danh mục (Categories)</Title>}
        extra={
          isAdmin && (
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAddClick}>
              Thêm danh mục
            </Button>
          )
        }
      >
        <CategoryList 
          onEdit={handleEditClick} 
          canEdit={isAdmin} 
        />
      </Card>

      {isAdmin && (
        <CategoryForm 
          visible={isFormVisible} 
          onCancel={handleFormCancel} 
          editingCategory={editingCategory} 
        />
      )}
    </div>
  );
};

export default CategoryManagementPage;
