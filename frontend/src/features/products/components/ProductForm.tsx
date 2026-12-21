import React, { useEffect } from 'react';
import { Form, Input, InputNumber, Select, Modal, message } from 'antd';
import { 
  useCreateProductMutation, 
  useUpdateProductMutation 
} from '../productApi';
import { useGetCategoriesQuery } from '../../categories/categoryApi';
import type { ProductDto, CreateProductRequest, UpdateProductRequest } from '../types';

interface ProductFormProps {
  visible: boolean;
  onCancel: () => void;
  editingProduct?: ProductDto | null;
}

const ProductForm: React.FC<ProductFormProps> = ({ 
  visible, 
  onCancel, 
  editingProduct 
}) => {
  const [form] = Form.useForm();
  
  const [createProduct, { isLoading: isCreating }] = useCreateProductMutation();
  const [updateProduct, { isLoading: isUpdating }] = useUpdateProductMutation();
  const { data: categories = [], isLoading: isLoadingCategories } = useGetCategoriesQuery();

  const isEditing = !!editingProduct;

  // Filter active categories for dropdown (if editing, keep the category even if inactive, but normally we just show all or active ones, let's show all since we can't fetch single inactive easily without complex logic)
  const categoryOptions = categories.map(c => ({
    label: c.name + (!c.isActive ? ' (Đã khóa)' : ''),
    value: c.id,
    disabled: !c.isActive && c.id !== editingProduct?.categoryId
  }));

  useEffect(() => {
    if (visible) {
      if (editingProduct) {
        form.setFieldsValue({
          sku: editingProduct.sku,
          name: editingProduct.name,
          description: editingProduct.description,
          costPrice: editingProduct.costPrice,
          sellingPrice: editingProduct.sellingPrice,
          categoryId: editingProduct.categoryId,
          unit: editingProduct.unit,
          barcode: editingProduct.barcode,
          imageUrl: editingProduct.imageUrl,
        });
      } else {
        form.resetFields();
      }
    }
  }, [visible, editingProduct, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      
      if (values.sellingPrice < values.costPrice) {
        form.setFields([{ name: 'sellingPrice', errors: ['Giá bán phải lớn hơn hoặc bằng giá gốc'] }]);
        return;
      }

      if (isEditing && editingProduct) {
        const req: UpdateProductRequest = {
          sku: values.sku,
          name: values.name,
          description: values.description,
          costPrice: values.costPrice,
          sellingPrice: values.sellingPrice,
          categoryId: values.categoryId,
          unit: values.unit ?? editingProduct.unit,
          barcode: values.barcode ?? editingProduct.barcode,
          imageUrl: values.imageUrl ?? editingProduct.imageUrl,
        };
        await updateProduct({ id: editingProduct.id, data: req }).unwrap();
        message.success('Cập nhật sản phẩm thành công');
      } else {
        const req: CreateProductRequest = {
          sku: values.sku,
          name: values.name,
          description: values.description,
          costPrice: values.costPrice,
          sellingPrice: values.sellingPrice,
          categoryId: values.categoryId,
          unit: values.unit,
          barcode: values.barcode,
          imageUrl: values.imageUrl,
        };
        await createProduct(req).unwrap();
        message.success('Tạo sản phẩm thành công');
      }
      
      form.resetFields();
      onCancel();
    } catch (error) {
      const err = error as { errorFields?: unknown; data?: { code?: string; description?: string; message?: string } };
      if (err?.errorFields) return;
      // Check for Conflict error returned from backend
      if (err?.data?.code === 'Conflict.Product.SkuExists' || err?.data?.code === 'Product.SkuExists') {
        form.setFields([{ name: 'sku', errors: ['Mã SKU này đã tồn tại'] }]);
      } else if (err?.data?.code === 'Validation.Category.Inactive') {
        form.setFields([{ name: 'categoryId', errors: ['Danh mục này đã bị khóa'] }]);
      } else if (err?.data?.description || err?.data?.message) {
        message.error(err.data.description || err.data.message);
      } else {
        message.error('Có lỗi xảy ra khi lưu sản phẩm');
      }
    }
  };

  return (
    <Modal
      title={isEditing ? 'Sửa sản phẩm' : 'Thêm sản phẩm mới'}
      open={visible}
      onOk={handleOk}
      onCancel={onCancel}
      confirmLoading={isCreating || isUpdating}
      okText="Lưu"
      cancelText="Hủy"
      width={700}
      style={{ maxWidth: '95vw' }}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" name="productForm">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
          <Form.Item
            name="sku"
            label="Mã SKU"
            rules={[
              { required: true, message: 'Vui lòng nhập mã SKU' },
              { max: 50, message: 'Mã SKU không được vượt quá 50 ký tự' },
              { pattern: /^[A-Za-z0-9\-_]+$/, message: 'SKU chỉ được chứa chữ cái, số, gạch ngang và gạch dưới' }
            ]}
          >
            <Input autoFocus placeholder="Ví dụ: SP-001" disabled={isEditing} />
          </Form.Item>
          
          <Form.Item
            name="categoryId"
            label="Danh mục"
            rules={[{ required: true, message: 'Vui lòng chọn danh mục' }]}
          >
            <Select 
              placeholder="Chọn danh mục" 
              options={categoryOptions}
              loading={isLoadingCategories}
              showSearch
              filterOption={(input, option) =>
                (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
              }
            />
          </Form.Item>
        </div>

        <Form.Item
          name="name"
          label="Tên sản phẩm"
          rules={[
            { required: true, message: 'Vui lòng nhập tên sản phẩm' },
            { max: 256, message: 'Tên sản phẩm không được vượt quá 256 ký tự' }
          ]}
        >
          <Input placeholder="Nhập tên sản phẩm" />
        </Form.Item>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
          <Form.Item
            name="costPrice"
            label="Giá nhập (VNĐ)"
            rules={[
              { required: true, message: 'Vui lòng nhập giá nhập' },
              { type: 'number', min: 0, message: 'Giá nhập không được âm' }
            ]}
          >
            <InputNumber 
              style={{ width: '100%' }}
              formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
              parser={value => Number(value!.replace(/\$\s?|(,*)/g, ''))}
              min={0 as number}
            />
          </Form.Item>

          <Form.Item
            name="sellingPrice"
            label="Giá bán (VNĐ)"
            rules={[
              { required: true, message: 'Vui lòng nhập giá bán' },
              { type: 'number', min: 0, message: 'Giá bán không được âm' }
            ]}
          >
            <InputNumber 
              style={{ width: '100%' }}
              formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
              parser={value => Number(value!.replace(/\$\s?|(,*)/g, ''))}
              min={0 as number}
            />
          </Form.Item>
        </div>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
          <Form.Item
            name="unit"
            label="Đơn vị tính"
            rules={[{ max: 50, message: 'Đơn vị tính tối đa 50 ký tự' }]}
          >
            <Input placeholder="VD: Hộp, Kg, Chai, Gói" />
          </Form.Item>

          <Form.Item
            name="barcode"
            label="Mã vạch (Barcode)"
            rules={[{ max: 100, message: 'Mã vạch tối đa 100 ký tự' }]}
          >
            <Input placeholder="VD: 8931234567890" />
          </Form.Item>
        </div>

        <Form.Item
          name="imageUrl"
          label="URL hình ảnh"
          rules={[{ max: 500, message: 'URL hình ảnh tối đa 500 ký tự' }]}
        >
          <Input placeholder="https://example.com/image.jpg" />
        </Form.Item>

        <Form.Item
          name="description"
          label="Mô tả"
        >
          <Input.TextArea 
            rows={4} 
            placeholder="Nhập mô tả cho sản phẩm (không bắt buộc)" 
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default ProductForm;
