import React, { useState } from 'react';
import { Modal, Form, InputNumber, Input, message } from 'antd';
import { ConfirmModal } from '../../../components/common';
import { useManualIssueMutation } from '../inventoryApi';

interface ManualIssueFormProps {
  productId: number;
  productName: string;
  currentQuantity: number;
  visible: boolean;
  onClose: () => void;
}

export const ManualIssueForm: React.FC<ManualIssueFormProps> = ({
  productId,
  productName,
  currentQuantity,
  visible,
  onClose,
}) => {
  const [form] = Form.useForm();
  const [manualIssue, { isLoading }] = useManualIssueMutation();
  const [pendingValues, setPendingValues] = useState<{ quantity: number; note: string } | null>(null);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setPendingValues({ quantity: values.quantity, note: values.note });
    } catch {
      // Validation errors are shown inline on form fields
    }
  };

  const handleConfirmSubmit = async () => {
    if (!pendingValues) return;
    try {
      await manualIssue({
        productId,
        quantity: pendingValues.quantity,
        note: pendingValues.note,
      }).unwrap();

      message.success('Xuất kho thủ công thành công!');
      setPendingValues(null);
      form.resetFields();
      onClose();
    } catch (error: unknown) {
      const err = error as { data?: { message?: string } };
      message.error(err?.data?.message || 'Có lỗi xảy ra khi xuất kho.');
    }
  };

  return (
    <>
      <Modal
        title={`Xuất kho thủ công: ${productName}`}
        open={visible}
        onOk={handleOk}
        onCancel={() => {
          setPendingValues(null);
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
          name="quantity"
          label="Số lượng xuất"
          rules={[
            { required: true, message: 'Vui lòng nhập số lượng' },
            { type: 'number', min: 1, message: 'Số lượng phải lớn hơn 0' },
            { type: 'number', max: currentQuantity, message: 'Không thể xuất vượt quá tồn hiện tại' }
          ]}
        >
          <InputNumber style={{ width: '100%' }} min={1} max={currentQuantity} />
        </Form.Item>
        <Form.Item
          name="note"
          label="Ghi chú"
          rules={[{ required: true, message: 'Vui lòng nhập ghi chú bắt buộc' }]}
        >
          <Input.TextArea rows={3} placeholder="Lý do xuất kho..." />
        </Form.Item>
      </Form>
      </Modal>
      <ConfirmModal
        open={pendingValues !== null}
        title="Xác nhận xuất kho thủ công?"
        description={
          pendingValues
            ? `Xuất ${pendingValues.quantity} đơn vị "${productName}" (tồn còn ${currentQuantity - pendingValues.quantity}). Thao tác này không thể hoàn tác.`
            : undefined
        }
        danger
        onConfirm={handleConfirmSubmit}
        onCancel={() => setPendingValues(null)}
        loading={isLoading}
      />
    </>
  );
};
