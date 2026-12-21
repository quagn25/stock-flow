import React from 'react';
import { Modal, Form, Input, Alert, Typography, message } from 'antd';
import { useMarkPaymentFailedMutation } from '../paymentApi';
import PaymentMethodTag from './PaymentMethodTag';
import type { PaymentDto } from '../types';

const { Text } = Typography;

interface Props {
  payment: PaymentDto | null;
  open: boolean;
  onClose: () => void;
}

const MarkPaymentFailedModal: React.FC<Props> = ({ payment, open, onClose }) => {
  const [form] = Form.useForm();
  const [markFailed, { isLoading }] = useMarkPaymentFailedMutation();

  const handleOk = async () => {
    if (!payment) return;
    try {
      const values = await form.validateFields();
      await markFailed({
        id: payment.id,
        body: {
          reason: values.reason.trim(),
        },
      }).unwrap();

      message.success('Đã cập nhật trạng thái thanh toán thất bại!');
      form.resetFields();
      onClose();
    } catch (err: unknown) {
      if ((err as { errorFields?: unknown })?.errorFields) return;
      const errMsg =
        (err as { data?: { description?: string; message?: string } })?.data?.description ||
        (err as { data?: { message?: string } })?.data?.message ||
        'Đánh dấu thất bại không thành công.';
      message.error(errMsg);
    }
  };

  return (
    <Modal
      title="Đánh dấu thanh toán thất bại"
      open={open}
      onOk={handleOk}
      onCancel={() => {
        form.resetFields();
        onClose();
      }}
      confirmLoading={isLoading}
      okText="Xác nhận thất bại"
      okButtonProps={{ danger: true }}
      cancelText="Hủy"
    >
      {payment && (
        <div>
          <div style={{ marginBottom: 16 }}>
            <p>
              <Text strong>Mã đơn hàng:</Text> {payment.orderCode}
            </p>
            <p>
              <Text strong>Khách hàng:</Text> {payment.customerName}
            </p>
            <p>
              <Text strong>Phương thức:</Text>{' '}
              <PaymentMethodTag method={payment.method} />
            </p>
            <p>
              <Text strong>Số tiền:</Text>{' '}
              <Text strong style={{ color: '#cf1322' }}>
                {payment.amount.toLocaleString('vi-VN')} đ
              </Text>
            </p>
          </div>

          <Alert
            type="warning"
            showIcon
            message="Lưu ý thao tác"
            description="Chỉ đánh dấu thất bại khi khách hàng từ chối nhận hàng (COD), hủy giao dịch chuyển khoản hoặc hết hạn thời gian thanh toán."
            style={{ marginBottom: 16 }}
          />

          <Form form={form} layout="vertical">
            <Form.Item
              name="reason"
              label="Lý do thất bại"
              rules={[
                { required: true, message: 'Vui lòng nhập lý do thất bại.' },
                { min: 5, message: 'Lý do phải có ít nhất 5 ký tự.' },
                { max: 500, message: 'Lý do không vượt quá 500 ký tự.' },
              ]}
            >
              <Input.TextArea
                rows={3}
                placeholder="VD: Khách hàng không nhận hàng khi shipper giao, hủy thanh toán..."
              />
            </Form.Item>
          </Form>
        </div>
      )}
    </Modal>
  );
};

export default MarkPaymentFailedModal;
