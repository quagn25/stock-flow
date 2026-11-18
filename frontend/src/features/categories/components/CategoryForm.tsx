import React, { useEffect } from 'react';
import { Form, Input, Modal, message } from 'antd';
import { 
  useCreateCategoryMutation, 
  useUpdateCategoryMutation 
} from '../categoryApi';
import type { CategoryDto, CreateCategoryRequest, UpdateCategoryRequest } from '../types';

interface CategoryFormProps {
  visible: boolean;
  onCancel: () => void;
  editingCategory?: CategoryDto | null;
}

const CategoryForm: React.FC<CategoryFormProps> = ({ 
  visible, 
  onCancel, 
  editingCategory 
}) => {
  const [form] = Form.useForm();
  
  const [createCategory, { isLoading: isCreating }] = useCreateCategoryMutation();
  const [updateCategory, { isLoading: isUpdating }] = useUpdateCategoryMutation();

  const isEditing = !!editingCategory;

  useEffect(() => {
    if (visible) {
      if (editingCategory) {
        form.setFieldsValue({
          name: editingCategory.name,
          description: editingCategory.description,
        });
      } else {
        form.resetFields();
      }
    }
  }, [visible, editingCategory, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      
      if (isEditing && editingCategory) {
        const req: UpdateCategoryRequest = {
          name: values.name,
          description: values.description,
        };
        await updateCategory({ id: editingCategory.id, data: req }).unwrap();
        message.success('Cập nhật danh mục thành công');
      } else {
        const req: CreateCategoryRequest = {
          name: values.name,
          description: values.description,
        };
        await createCategory(req).unwrap();
        message.success('Tạo danh mục thành công');
      }
      
      form.resetFields();
      onCancel();
    } catch (error) {
      const err = error as { data?: { code?: string, message?: string }, errorFields?: unknown[] };
      // Check for Conflict error returned from backend
      if (err?.data?.code === 'Conflict.Category.NameExists') {
        form.setFields([{ name: 'name', errors: ['Tên danh mục này đã tồn tại'] }]);
      } else if (err?.data?.message) {
        message.error(err.data.message);
      } else if (!err?.errorFields) {
        // If not a form validation error
        message.error('Có lỗi xảy ra khi lưu danh mục');
      }
    }
  };

  return (
    <Modal
      title={isEditing ? 'Sửa danh mục' : 'Thêm danh mục mới'}
      open={visible}
      onOk={handleOk}
      onCancel={onCancel}
      confirmLoading={isCreating || isUpdating}
      okText="Lưu"
      cancelText="Hủy"
      destroyOnClose
    >
      <Form form={form} layout="vertical" name="categoryForm">
        <Form.Item
          name="name"
          label="Tên danh mục"
          rules={[
            { required: true, message: 'Vui lòng nhập tên danh mục' },
            { max: 256, message: 'Tên danh mục không được vượt quá 256 ký tự' }
          ]}
        >
          <Input autoFocus placeholder="Nhập tên danh mục (VD: Điện thoại)" />
        </Form.Item>
        
        <Form.Item
          name="description"
          label="Mô tả"
        >
          <Input.TextArea 
            rows={4} 
            placeholder="Nhập mô tả cho danh mục (không bắt buộc)" 
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default CategoryForm;
