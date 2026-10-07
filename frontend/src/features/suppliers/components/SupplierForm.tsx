import React, { useEffect } from 'react';
import { Modal, Form, Input, message } from 'antd';
import { 
  useCreateSupplierMutation, 
  useUpdateSupplierMutation 
} from '../supplierApi';
import type { SupplierDto, CreateSupplierRequest, UpdateSupplierRequest } from '../types';

interface SupplierFormProps {
  visible: boolean;
  onCancel: () => void;
  editingSupplier: SupplierDto | null;
}

const SupplierForm: React.FC<SupplierFormProps> = ({ visible, onCancel, editingSupplier }) => {
  const [form] = Form.useForm();
  
  const [createSupplier, { isLoading: isCreating }] = useCreateSupplierMutation();
  const [updateSupplier, { isLoading: isUpdating }] = useUpdateSupplierMutation();

  useEffect(() => {
    if (visible) {
      if (editingSupplier) {
        form.setFieldsValue({
          name: editingSupplier.name,
          contactName: editingSupplier.contactName,
          phone: editingSupplier.phone,
          email: editingSupplier.email,
          address: editingSupplier.address,
        });
      } else {
        form.resetFields();
      }
    }
  }, [visible, editingSupplier, form]);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      
      if (editingSupplier) {
        const updateData: UpdateSupplierRequest = {
          name: values.name,
          contactName: values.contactName,
          phone: values.phone,
          email: values.email,
          address: values.address,
        };
        await updateSupplier({ id: editingSupplier.id, data: updateData }).unwrap();
        message.success('Cập nhật nhà cung cấp thành công!');
      } else {
        const createData: CreateSupplierRequest = {
          name: values.name,
          contactName: values.contactName,
          phone: values.phone,
          email: values.email,
          address: values.address,
        };
        await createSupplier(createData).unwrap();
        message.success('Tạo nhà cung cấp thành công!');
      }
      
      onCancel();
    } catch (error: unknown) {
      // Bỏ qua lỗi validate của Form
      const err = error as { errorFields?: unknown; data?: { message?: string } };
      if (err.errorFields) return;
      
      message.error(err.data?.message || 'Có lỗi xảy ra khi lưu nhà cung cấp.');
    }
  };

  return (
    <Modal
      title={editingSupplier ? 'Chỉnh sửa Nhà cung cấp' : 'Thêm Nhà cung cấp mới'}
      open={visible}
      onOk={handleSubmit}
      onCancel={onCancel}
      confirmLoading={isCreating || isUpdating}
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
      >
        <Form.Item
          name="name"
          label="Tên nhà cung cấp"
          rules={[{ required: true, message: 'Vui lòng nhập tên nhà cung cấp!' }]}
        >
          <Input />
        </Form.Item>
        <Form.Item
          name="contactName"
          label="Người liên hệ"
          rules={[{ required: true, message: 'Vui lòng nhập tên người liên hệ!' }]}
        >
          <Input />
        </Form.Item>
        <Form.Item
          name="phone"
          label="Điện thoại"
          rules={[{ required: true, message: 'Vui lòng nhập số điện thoại!' }]}
        >
          <Input />
        </Form.Item>
        <Form.Item
          name="email"
          label="Email"
        >
          <Input type="email" />
        </Form.Item>
        <Form.Item
          name="address"
          label="Địa chỉ"
        >
          <Input.TextArea rows={3} />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default SupplierForm;
