import React, { useEffect } from 'react';
import { Modal, Form, Input, InputNumber, Typography, message } from 'antd';
import { useVerifyBankTransferMutation } from '../paymentApi';
import type { PaymentDto } from '../types';

const { Text } = Typography;

interface Props {
  payment: PaymentDto | null;
  open: boolean;
  onClose: () => void;
}

const VerifyBankTransferModal: React.FC<Props> = ({ payment, open, onClose }) => {
  const [form] = Form.useForm();
  const [verifyBankTransfer, { isLoading }] = useVerifyBankTransferMutation();

  useEffect(() => {
    if (open && payment) {
      form.setFieldsValue({
        receivedAmount: payment.amount,
      });
    }
  }, [payment, open, form]);

  const handleOk = async () => {
    if (!payment) return;
    try {
      const values = await form.validateFields();
      if (values.receivedAmount !== payment.amount) {
        message.error(`Số tiền thực nhận (${values.receivedAmount?.toLocaleString('vi-VN')} đ) phải bằng chính xác số tiền đơn hàng (${payment.amount.toLocaleString('vi-VN')} đ).`);
        return;
      }

      await verifyBankTransfer({
        id: payment.id,
        body: {
          transactionCode: values.transactionCode.trim(),
          receivedAmount: values.receivedAmount,
          note: values.note,
        },
      }).unwrap();

      message.success('Đối soát chuyển khoản ngân hàng thành công!');
      form.resetFields();
      onClose();
    } catch (err: unknown) {
      if ((err as { errorFields?: unknown })?.errorFields) return;
      const errMsg = (err as { data?: { description?: string; message?: string } })?.data?.description
        || (err as { data?: { message?: string } })?.data?.message
        || 'Đối soát chuyển khoản thất bại.';
      message.error(errMsg);
    }
  };

  return (
    <Modal
      title="Đối soát chuyển khoản ngân hàng"
      open={open}
      onOk={handleOk}
      onCancel={() => {
        form.resetFields();
        onClose();
      }}
      confirmLoading={isLoading}
      okText="Xác nhận đối soát"
      cancelText="Hủy"
    >
      {payment && (
        <div>
          <div style={{ marginBottom: 16 }}>
            <p><Text strong>Mã đơn hàng:</Text> {payment.orderCode}</p>
            <p><Text strong>Khách hàng:</Text> {payment.customerName}</p>
            <p><Text strong>Số tiền cần đối soát:</Text> <Text type="success" strong>{payment.amount.toLocaleString('vi-VN')} đ</Text></p>
          </div>

          <Form form={form} layout="vertical">
            <Form.Item
              name="transactionCode"
              label="Mã giao dịch ngân hàng (FT Code / Transaction ID)"
              rules={[
                { required: true, message: 'Vui lòng nhập mã giao dịch ngân hàng.' },
                { max: 100, message: 'Mã giao dịch không vượt quá 100 ký tự.' },
              ]}
            >
              <Input placeholder="VD: FT241012984532..." />
            </Form.Item>

            <Form.Item
              name="receivedAmount"
              label="Số tiền thực nhận (VNĐ)"
              rules={[
                { required: true, message: 'Vui lòng nhập số tiền thực nhận.' },
              ]}
            >
              <InputNumber
                style={{ width: '100%' }}
                formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                parser={(val) => Number(val?.replace(/\$\s?|(,*)/g, ''))}
                placeholder="Nhập số tiền..."
              />
            </Form.Item>

            <Form.Item name="note" label="Ghi chú ngân hàng / Người chuyển">
              <Input.TextArea rows={2} placeholder="VD: Khách chuyển từ tài khoản VCB 0123..." />
            </Form.Item>
          </Form>
        </div>
      )}
    </Modal>
  );
};

export default VerifyBankTransferModal;
