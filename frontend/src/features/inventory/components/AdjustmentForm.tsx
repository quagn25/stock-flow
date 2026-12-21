import React from 'react';
import { Modal, Form, InputNumber, Input, message } from 'antd';
import { useAdjustInventoryMutation } from '../inventoryApi';

interface AdjustmentFormProps {
  productId: number;
  productName: string;
  currentQuantity: number;
  visible: boolean;
  onClose: () => void;
}

export const AdjustmentForm: React.FC<AdjustmentFormProps> = ({
  productId,
  productName,
  currentQuantity,
  visible,
  onClose,
}) => {
  const [form] = Form.useForm();
  const [adjustInventory, { isLoading }] = useAdjustInventoryMutation();

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      await adjustInventory({
        productId,
        quantityChange: values.quantityChange,
        note: values.note,
      }).unwrap();
      
      message.success('Điều chỉnh tồn kho thành công!');
      form.resetFields();
      onClose();
    } catch (error: unknown) {
      const err = error as { data?: { message?: string } };
      message.error(err?.data?.message || 'Có lỗi xảy ra khi điều chỉnh tồn kho.');
    }
  };

  return (
    <Modal
      title={`Điều chỉnh tồn kho: ${productName}`}
      open={visible}
      onOk={handleOk}
      onCancel={() => {
        form.resetFields();
        onClose();
      }}
      confirmLoading={isLoading}
      okText="Xác nhận"
      cancelText="Hủy"
    >
      <div style={{ marginBottom: 16 }}>
        <strong>Tồn hiện tại:</strong> {currentQuantity}
      </div>
      <Form form={form} layout="vertical">
        <Form.Item
          name="quantityChange"
          label="Số lượng thay đổi (+/-)"
          rules={[
            { required: true, message: 'Vui lòng nhập số lượng' },
            {
              validator: (_, value) => {
                if (value === 0) {
                  return Promise.reject(new Error('Số lượng thay đổi không được bằng 0'));
                }
                return Promise.resolve();
              }
            }
          ]}
        >
          <InputNumber style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item
          name="note"
          label="Ghi chú"
          rules={[{ required: true, message: 'Vui lòng nhập ghi chú bắt buộc' }]}
        >
          <Input.TextArea rows={3} placeholder="Lý do điều chỉnh..." />
        </Form.Item>
      </Form>
    </Modal>
  );
};
