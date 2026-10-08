import React, { useState, useEffect } from 'react';
import { Modal, Form, InputNumber, Input, message, Alert } from 'antd';
import { useStocktakeMutation } from '../inventoryApi';

interface StocktakeFormProps {
  productId: number;
  productName: string;
  currentQuantity: number;
  visible: boolean;
  onClose: () => void;
}

export const StocktakeForm: React.FC<StocktakeFormProps> = ({
  productId,
  productName,
  currentQuantity,
  visible,
  onClose,
}) => {
  const [form] = Form.useForm();
  const [stocktake, { isLoading }] = useStocktakeMutation();
  const [diff, setDiff] = useState<number | null>(null);

  const countedQuantity = Form.useWatch('countedQuantity', form);

  useEffect(() => {
    if (countedQuantity !== undefined && countedQuantity !== null) {
      setDiff(countedQuantity - currentQuantity);
    } else {
      setDiff(null);
    }
  }, [countedQuantity, currentQuantity]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      await stocktake({
        productId,
        countedQuantity: values.countedQuantity,
        note: values.note,
      }).unwrap();
      
      message.success('Kiểm kê thành công!');
      form.resetFields();
      setDiff(null);
      onClose();
    } catch (error: any) {
      message.error(error.data?.message || 'Có lỗi xảy ra khi kiểm kê.');
    }
  };

  return (
    <Modal
      title={`Kiểm kê: ${productName}`}
      open={visible}
      onOk={handleOk}
      onCancel={() => {
        form.resetFields();
        setDiff(null);
        onClose();
      }}
      confirmLoading={isLoading}
      okText="Xác nhận"
      cancelText="Hủy"
    >
      <div style={{ marginBottom: 16 }}>
        <strong>Tồn hệ thống:</strong> {currentQuantity}
      </div>
      {diff !== null && diff !== 0 && (
        <Alert 
          type={diff > 0 ? "success" : "warning"} 
          message={`Chênh lệch: ${diff > 0 ? '+' : ''}${diff}`} 
          style={{ marginBottom: 16 }}
        />
      )}
      <Form form={form} layout="vertical">
        <Form.Item
          name="countedQuantity"
          label="Số lượng thực tế (đếm được)"
          rules={[
            { required: true, message: 'Vui lòng nhập số lượng thực tế' },
            { type: 'number', min: 0, message: 'Số lượng không được âm' }
          ]}
        >
          <InputNumber style={{ width: '100%' }} min={0} />
        </Form.Item>
        <Form.Item
          name="note"
          label="Ghi chú"
          rules={[{ required: true, message: 'Vui lòng nhập ghi chú' }]}
        >
          <Input.TextArea rows={3} placeholder="Ghi chú đợt kiểm kê..." />
        </Form.Item>
      </Form>
    </Modal>
  );
};
