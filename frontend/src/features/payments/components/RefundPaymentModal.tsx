import React from 'react';
import { Modal, Form, Input, Alert, Typography, message } from 'antd';
import { useRefundPaymentMutation } from '../paymentApi';
import type { PaymentDto } from '../types';

const { Text } = Typography;

interface Props {
  payment: PaymentDto | null;
  open: boolean;
  onClose: () => void;
}

const RefundPaymentModal: React.FC<Props> = ({ payment, open, onClose }) => {
  const [form] = Form.useForm();
  const [refundPayment, { isLoading }] = useRefundPaymentMutation();

  const handleOk = async () => {
    if (!payment) return;
    try {
      const values = await form.validateFields();
      await refundPayment({
        id: payment.id,
        body: {
          refundReference: values.refundReference.trim(),
          reason: values.reason.trim(),
        },
      }).unwrap();

      message.success('Đã cập nhật trạng thái hoàn tiền thành công!');
      form.resetFields();
      onClose();
    } catch (err: unknown) {
      if ((err as { errorFields?: unknown })?.errorFields) return;
      const errMsg = (err as { data?: { description?: string; message?: string } })?.data?.description
        || (err as { data?: { message?: string } })?.data?.message
        || 'Hoàn tiền thất bại.';
      message.error(errMsg);
    }
  };

  return (
    <Modal
      title="Xác nhận hoàn tiền cho đơn hàng"
      open={open}
      onOk={handleOk}
      onCancel={() => {
        form.resetFields();
        onClose();
      }}
      confirmLoading={isLoading}
      okText="Xác nhận hoàn tiền"
      okButtonProps={{ danger: true }}
      cancelText="Hủy"
    >
      {payment && (
        <div>
          <div style={{ marginBottom: 16 }}>
            <p><Text strong>Mã đơn hàng:</Text> {payment.orderCode}</p>
            <p><Text strong>Khách hàng:</Text> {payment.customerName}</p>
            <p><Text strong>Số tiền hoàn:</Text> <Text type="danger" strong>{payment.amount.toLocaleString('vi-VN')} đ</Text></p>
          </div>

          <Alert
            type="error"
            showIcon
            message="Hành động tài chính quan trọng"
            description="Chỉ thực hiện thao tác này khi tiền đã được hoàn trả thành công về tài khoản của khách hàng qua ngân hàng hoặc cổng thanh toán. Trạng thái sau khi hoàn tiền là cuối cùng và không thể đảo ngược."
            style={{ marginBottom: 16 }}
          />

          <Form form={form} layout="vertical">
            <Form.Item
              name="refundReference"
              label="Mã đối chiếu hoàn tiền (Refund Reference Code)"
              rules={[
                { required: true, message: 'Vui lòng nhập mã đối chiếu hoàn tiền.' },
                { max: 100, message: 'Mã đối chiếu không vượt quá 100 ký tự.' },
              ]}
            >
              <Input placeholder="VD: REF-VCB-20261012-001..." />
            </Form.Item>

            <Form.Item
              name="reason"
              label="Lý do hoàn tiền"
              rules={[
                { required: true, message: 'Vui lòng nhập lý do hoàn tiền.' },
                { max: 500, message: 'Lý do không vượt quá 500 ký tự.' },
              ]}
            >
              <Input.TextArea rows={3} placeholder="VD: Khách hàng đổi trả sản phẩm lỗi..." />
            </Form.Item>
          </Form>
        </div>
      )}
    </Modal>
  );
};

export default RefundPaymentModal;
