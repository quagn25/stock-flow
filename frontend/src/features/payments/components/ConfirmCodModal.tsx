import React from 'react';
import { Modal, Form, Input, Alert, Typography, message } from 'antd';
import { useConfirmCodMutation } from '../paymentApi';
import type { PaymentDto } from '../types';

const { Text } = Typography;

interface Props {
  payment: PaymentDto | null;
  open: boolean;
  onClose: () => void;
}

const ConfirmCodModal: React.FC<Props> = ({ payment, open, onClose }) => {
  const [form] = Form.useForm();
  const [confirmCod, { isLoading }] = useConfirmCodMutation();

  const handleOk = async () => {
    if (!payment) return;
    try {
      const values = await form.validateFields();
      await confirmCod({
        id: payment.id,
        body: { note: values.note },
      }).unwrap();
      message.success('Đã xác nhận thu tiền COD thành công!');
      form.resetFields();
      onClose();
    } catch (err: unknown) {
      if ((err as { errorFields?: unknown })?.errorFields) return;
      const errMsg = (err as { data?: { description?: string; message?: string } })?.data?.description 
        || (err as { data?: { message?: string } })?.data?.message 
        || 'Xác nhận COD thất bại.';
      message.error(errMsg);
    }
  };

  return (
    <Modal
      title="Xác nhận thu tiền COD"
      open={open}
      onOk={handleOk}
      onCancel={() => {
        form.resetFields();
        onClose();
      }}
      confirmLoading={isLoading}
      okText="Xác nhận đã thu tiền"
      cancelText="Hủy"
    >
      {payment && (
        <div style={{ marginBottom: 16 }}>
          <p><Text strong>Mã đơn hàng:</Text> {payment.orderCode}</p>
          <p><Text strong>Khách hàng:</Text> {payment.customerName}</p>
          <p><Text strong>Số tiền thu:</Text> <Text type="danger" strong>{payment.amount.toLocaleString('vi-VN')} đ</Text></p>
          <Alert
            type="warning"
            showIcon
            message="Lưu ý"
            description="Hành động này ghi nhận tiền mặt đã thu từ người giao hàng hoặc khách hàng. Vui lòng kiểm đếm kỹ trước khi xác nhận."
            style={{ marginBottom: 16 }}
          />
          <Form form={form} layout="vertical">
            <Form.Item name="note" label="Ghi chú / Số phiếu thu (Tùy chọn)">
              <Input.TextArea rows={3} placeholder="VD: Shipper Nguyễn Văn A đã nộp tiền..." />
            </Form.Item>
          </Form>
        </div>
      )}
    </Modal>
  );
};

export default ConfirmCodModal;
