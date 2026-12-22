import React, { useEffect } from 'react';
import { Form, Input, Modal, message, Checkbox } from 'antd';
import {
  useCreateAddressMutation,
  useUpdateAddressMutation,
  useGetMyProfileQuery
} from '../customerApi';
import { useAppSelector } from '../../../store/hooks';
import { applyAddressApiError, VN_MOBILE_PHONE_REGEX } from '../addressValidation';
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
  const user = useAppSelector((state) => state.auth.user);

  const [createAddress, { isLoading: isCreating }] = useCreateAddressMutation();
  const [updateAddress, { isLoading: isUpdating }] = useUpdateAddressMutation();

  const isEditing = !!editingAddress;

  const { data: profile } = useGetMyProfileQuery(undefined, {
    skip: !visible || isEditing || !user,
  });

  useEffect(() => {
    if (visible) {
      if (editingAddress) {
        form.setFieldsValue({
          recipientName: editingAddress.recipientName,
          phone: editingAddress.phone,
          addressLine: editingAddress.addressLine,
          ward: editingAddress.ward,
          province: editingAddress.province,
          isDefault: editingAddress.isDefault,
        });
      } else {
        form.resetFields();
        form.setFieldsValue({
          recipientName: profile?.fullName || user?.fullName || '',
          phone: profile?.phoneNumber || '',
          isDefault: false,
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, editingAddress, form]);

  useEffect(() => {
    if (!visible || isEditing) return;
    const updates: { recipientName?: string; phone?: string } = {};
    const defaultName = profile?.fullName || user?.fullName || '';
    const defaultPhone = profile?.phoneNumber || '';

    if (defaultName && !form.isFieldTouched('recipientName') && !form.getFieldValue('recipientName')) {
      updates.recipientName = defaultName;
    }
    if (defaultPhone && !form.isFieldTouched('phone') && !form.getFieldValue('phone')) {
      updates.phone = defaultPhone;
    }
    if (Object.keys(updates).length > 0) {
      form.setFieldsValue(updates);
    }
  }, [visible, isEditing, profile, user, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const payload: CreateCustomerAddressRequest = {
        recipientName: values.recipientName.trim(),
        phone: values.phone.trim(),
        addressLine: values.addressLine.trim(),
        ward: values.ward.trim(),
        district: '',
        province: values.province.trim(),
        isDefault: Boolean(values.isDefault),
      };

      if (isEditing && editingAddress) {
        const req: UpdateCustomerAddressRequest = {
          ...payload,
        };
        await updateAddress({ id: editingAddress.id, data: req }).unwrap();
        message.success('Cập nhật địa chỉ thành công');
      } else {
        await createAddress(payload).unwrap();
        message.success('Thêm địa chỉ thành công');
      }

      form.resetFields();
      onCancel();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      if (error?.errorFields?.length) {
        form.scrollToField(error.errorFields[0].name, { behavior: 'smooth', block: 'center' });
        const firstMsg = error.errorFields[0].errors?.[0];
        if (firstMsg) message.error(firstMsg);
        return;
      }
      message.error(applyAddressApiError(error, form, 'Có lỗi xảy ra khi lưu địa chỉ'));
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
      <Form form={form} layout="vertical" scrollToFirstError>
        <Form.Item
          name="recipientName"
          label="Tên người nhận"
          rules={[
            { required: true, whitespace: true, message: 'Vui lòng nhập tên người nhận' },
            {
              validator: async (_, value?: string) => {
                const trimmed = (value ?? '').trim();
                if (!trimmed) return;
                if (trimmed.length < 2) {
                  throw new Error('Tên người nhận phải có ít nhất 2 ký tự');
                }
                if (trimmed.length > 100) {
                  throw new Error('Tên người nhận không được vượt quá 100 ký tự');
                }
              },
            },
          ]}
        >
          <Input placeholder="Nhập tên người nhận" maxLength={100} />
        </Form.Item>

        <Form.Item
          name="phone"
          label="Số điện thoại"
          rules={[
            { required: true, whitespace: true, message: 'Vui lòng nhập số điện thoại' },
            {
              validator: async (_, value?: string) => {
                const trimmed = (value ?? '').trim();
                if (!trimmed) return;
                if (!VN_MOBILE_PHONE_REGEX.test(trimmed)) {
                  throw new Error('Số điện thoại phải gồm 10 số, bắt đầu bằng 03, 05, 07, 08 hoặc 09');
                }
              },
            },
          ]}
        >
          <Input placeholder="Ví dụ: 0912345678" maxLength={10} />
        </Form.Item>

        <Form.Item
          name="province"
          label="Tỉnh/Thành phố"
          rules={[
            { required: true, whitespace: true, message: 'Vui lòng nhập Tỉnh/Thành phố' },
            {
              validator: async (_, value?: string) => {
                const trimmed = (value ?? '').trim();
                if (!trimmed) return;
                if (trimmed.length < 2) {
                  throw new Error('Tỉnh/Thành phố phải có ít nhất 2 ký tự');
                }
              },
            },
          ]}
        >
          <Input placeholder="Nhập Tỉnh/Thành phố" />
        </Form.Item>

        <Form.Item
          name="ward"
          label="Phường/Xã"
          rules={[
            { required: true, whitespace: true, message: 'Vui lòng nhập Phường/Xã' },
            {
              validator: async (_, value?: string) => {
                const trimmed = (value ?? '').trim();
                if (!trimmed) return;
                if (trimmed.length < 2) {
                  throw new Error('Phường/Xã phải có ít nhất 2 ký tự');
                }
              },
            },
          ]}
        >
          <Input placeholder="Nhập Phường/Xã" />
        </Form.Item>

        <Form.Item
          name="addressLine"
          label="Địa chỉ chi tiết (Số nhà, đường...)"
          rules={[
            { required: true, whitespace: true, message: 'Vui lòng nhập địa chỉ chi tiết' },
            {
              validator: async (_, value?: string) => {
                const trimmed = (value ?? '').trim();
                if (!trimmed) return;
                if (trimmed.length < 5) {
                  throw new Error('Địa chỉ chi tiết phải có ít nhất 5 ký tự');
                }
              },
            },
          ]}
        >
          <Input placeholder="Nhập địa chỉ chi tiết" />
        </Form.Item>

        <Form.Item name="isDefault" valuePropName="checked">
          <Checkbox>Đặt làm địa chỉ mặc định</Checkbox>
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default AddressForm;
