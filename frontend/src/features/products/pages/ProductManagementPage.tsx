import React, { useState } from 'react';
import { Card, Button, Typography, Space, message } from 'antd';
import {
  PlusOutlined,
  FileExcelOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import { useAppSelector } from '../../../store/hooks';
import ProductList from '../components/ProductList';
import ProductForm from '../components/ProductForm';
import { ImportProductModal } from '../components/ImportProductModal';
import { downloadProductsExcel } from '../productApi';
import type { ProductDto } from '../types';

const { Title } = Typography;

export const ProductManagementPage: React.FC = () => {
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [isImportModalVisible, setIsImportModalVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductDto | null>(null);
  const [exporting, setExporting] = useState(false);

  const { user, accessToken } = useAppSelector((state) => state.auth);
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

  const handleExportExcel = async () => {
    try {
      setExporting(true);
      await downloadProductsExcel(accessToken);
      message.success('Đã xuất file Excel danh sách sản phẩm thành công!');
    } catch {
      message.error('Không thể xuất file Excel. Vui lòng thử lại sau.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div style={{ padding: '24px' }}>
      <Card 
        title={<Title level={4} style={{ margin: 0 }}>Quản lý Sản phẩm (Products)</Title>}
        extra={
          canEdit && (
            <Space wrap>
              <Button
                icon={<FileExcelOutlined style={{ color: '#52c41a' }} />}
                onClick={handleExportExcel}
                loading={exporting}
              >
                Xuất Excel
              </Button>
              <Button
                icon={<UploadOutlined />}
                onClick={() => setIsImportModalVisible(true)}
              >
                Nhập Excel
              </Button>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={handleAddClick}
              >
                Thêm sản phẩm
              </Button>
            </Space>
          )
        }
      >
        <ProductList 
          onEdit={handleEditClick} 
          canEdit={canEdit} 
        />
      </Card>

      {canEdit && (
        <>
          <ProductForm 
            visible={isFormVisible} 
            onCancel={handleFormCancel} 
            editingProduct={editingProduct} 
          />
          <ImportProductModal
            visible={isImportModalVisible}
            onClose={() => setIsImportModalVisible(false)}
          />
        </>
      )}
    </div>
  );
};

export default ProductManagementPage;
