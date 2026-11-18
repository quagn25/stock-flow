import React, { useEffect } from 'react';
import { Form, Input, Modal, message, Checkbox } from 'antd';
import {
  useCreateAddressMutation,
  useUpdateAddressMutation
} from '../customerApi';
import type { CustomerAddress, CreateCustomerAddressRequest, UpdateCustomerAddressRequest } from '../types';

interface AddressFormProps {
  visible: boolean;
  onCancel: () => void;
  editingAddress?: CustomerAddress | null;
}

const AddressForm: React.FC<AddressFormProps> = ({
  visible,
  onCancel,
  editingAddress
}) => {
  const [form] = Form.useForm();

  const [createAddress, { isLoading: isCreating }] = useCreateAddressMutation();
  const [updateAddress, { isLoading: isUpdating }] = useUpdateAddressMutation();

  const isEditing = !!editingAddress;

  useEffect(() => {
    if (visible) {
      if (editingAddress) {
        form.setFieldsValue({
          recipientName: editingAddress.recipientName,
          phone: editingAddress.phone,
          addressLine: editingAddress.addressLine,
          ward: editingAddress.ward,
          district: editingAddress.district,
          province: editingAddress.province,
          isDefault: editingAddress.isDefault,
        });
      } else {
        form.resetFields();
        form.setFieldsValue({ isDefault: false });
      }
    }
  }, [visible, editingAddress, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();

      if (isEditing && editingAddress) {
        const req: UpdateCustomerAddressRequest = {
          ...values
        };
        await updateAddress({ id: editingAddress.id, data: req }).unwrap();
        message.success('Cập nhật địa chỉ thành công');
      } else {
        const req: CreateCustomerAddressRequest = {
          ...values
        };
        await createAddress(req).unwrap();
        message.success('Thêm địa chỉ thành công');
      }

      form.resetFields();
      onCancel();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      if (!error?.errorFields) {
        message.error(error?.data?.message || 'Có lỗi xảy ra khi lưu địa chỉ');
      }
    }
  };

  return (
    <Modal
      title={isEditing ? 'Sửa địa chỉ' : 'Thêm địa chỉ mới'}
      open={visible}
      onOk={handleOk}
      onCancel={onCancel}
      confirmLoading={isCreating || isUpdating}
      okText="Lưu"
      cancelText="Hủy"
      destroyOnClose
    >
      <Form form={form} layout="vertical">
        <Form.Item
          name="recipientName"
          label="Tên người nhận"
          rules={[{ required: true, message: 'Vui lòng nhập tên người nhận' }]}
        >
          <Input placeholder="Nhập tên người nhận" />
        </Form.Item>

        <Form.Item
          name="phone"
          label="Số điện thoại"
          rules={[
            { required: true, message: 'Vui lòng nhập số điện thoại' },
            { pattern: /^[0-9]+$/, message: 'Số điện thoại không hợp lệ' }
          ]}
        >
          <Input placeholder="Nhập số điện thoại" />
        </Form.Item>

        <Form.Item
          name="addressLine"
          label="Địa chỉ chi tiết (Số nhà, đường...)"
          rules={[{ required: true, message: 'Vui lòng nhập địa chỉ chi tiết' }]}
        >
          <Input placeholder="Nhập địa chỉ chi tiết" />
        </Form.Item>

        <Form.Item
          name="ward"
          label="Phường/Xã"
        >
          <Input placeholder="Nhập Phường/Xã" />
        </Form.Item>

        <Form.Item
          name="district"
          label="Quận/Huyện"
        >
          <Input placeholder="Nhập Quận/Huyện" />
        </Form.Item>

        <Form.Item
          name="province"
          label="Tỉnh/Thành phố"
        >
          <Input placeholder="Nhập Tỉnh/Thành phố" />
        </Form.Item>

        <Form.Item name="isDefault" valuePropName="checked">
          <Checkbox>Đặt làm địa chỉ mặc định</Checkbox>
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default AddressForm;
