import React from 'react';
import { Drawer, Descriptions, Divider, Spin, Button, Space, Typography, Grid } from 'antd';
import { CheckCircleOutlined, AuditOutlined, RollbackOutlined, CloseCircleOutlined } from '@ant-design/icons';
import { useGetAdminPaymentByIdQuery } from '../paymentApi';
import PaymentStatusTag from './PaymentStatusTag';
import PaymentMethodTag from './PaymentMethodTag';
import PaymentHistoryTimeline from './PaymentHistoryTimeline';
import type { PaymentDto } from '../types';

const { Title, Text } = Typography;

interface Props {
  paymentId: number | null;
  onClose: () => void;
  onAction: (action: string, payment: PaymentDto) => void;
}

const PaymentDetailDrawer: React.FC<Props> = ({ paymentId, onClose, onAction }) => {
  const screens = Grid.useBreakpoint();
  const isMobile = screens.md === false;
  const { data: payment, isLoading, isError } = useGetAdminPaymentByIdQuery(paymentId as number, {
    skip: !paymentId,
  });

  return (
    <Drawer
      title={`Chi tiết thanh toán #${payment?.id || ''}`}
      width={isMobile ? '100%' : 680}
      open={!!paymentId}
      onClose={onClose}
    >
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: 50 }}>
          <Spin size="large" />
        </div>
      ) : isError || !payment ? (
        <div style={{ color: 'red' }}>Không thể tải thông tin thanh toán hoặc bản ghi không tồn tại.</div>
      ) : (
        <div>
          {/* Allowed actions row */}
          {payment.allowedActions && payment.allowedActions.length > 0 && (
            <div style={{ marginBottom: 16, display: 'flex', gap: '8px' }}>
              <Space wrap>
                {payment.allowedActions.includes('confirm-cod') && (
                  <Button
                    type="primary"
                    icon={<CheckCircleOutlined />}
                    onClick={() => onAction('confirm-cod', payment)}
                  >
                    Xác nhận thu tiền COD
                  </Button>
                )}
                {payment.allowedActions.includes('verify-bank-transfer') && (
                  <Button
                    type="primary"
                    icon={<AuditOutlined />}
                    onClick={() => onAction('verify-bank-transfer', payment)}
                  >
                    Đối soát ngân hàng
                  </Button>
                )}
                {payment.allowedActions.includes('mark-failed') && (
                  <Button
                    danger
                    icon={<CloseCircleOutlined />}
                    onClick={() => onAction('mark-failed', payment)}
                  >
                    Đánh dấu thất bại
                  </Button>
                )}
                {payment.allowedActions.includes('refund') && (
                  <Button
                    danger
                    icon={<RollbackOutlined />}
                    onClick={() => onAction('refund', payment)}
                  >
                    Hoàn tiền
                  </Button>
                )}
              </Space>
            </div>
          )}

          <Descriptions title="Thông tin giao dịch" bordered column={isMobile ? 1 : 2} size="small">
            <Descriptions.Item label="Mã giao dịch">
              {payment.transactionCode ? <Text code>{payment.transactionCode}</Text> : 'Chưa có'}
            </Descriptions.Item>
            <Descriptions.Item label="Số tiền">
              <Text strong style={{ fontSize: 16, color: '#3f8600' }}>
                {payment.amount.toLocaleString('vi-VN')} đ
              </Text>
            </Descriptions.Item>
            <Descriptions.Item label="Phương thức">
              <PaymentMethodTag method={payment.method} />
            </Descriptions.Item>
            <Descriptions.Item label="Trạng thái">
              <PaymentStatusTag status={payment.status} />
            </Descriptions.Item>
            <Descriptions.Item label="Ngày tạo">
              {new Date(payment.createdAt).toLocaleString('vi-VN')}
            </Descriptions.Item>
            <Descriptions.Item label="Ngày thanh toán">
              {payment.paidAt ? new Date(payment.paidAt).toLocaleString('vi-VN') : 'Chưa thanh toán'}
            </Descriptions.Item>
            {payment.refundReference && (
              <Descriptions.Item label="Mã hoàn tiền" span={2}>
                <Text code type="danger">{payment.refundReference}</Text>
                {payment.refundedAt && ` (Vào lúc: ${new Date(payment.refundedAt).toLocaleString('vi-VN')})`}
              </Descriptions.Item>
            )}
            {payment.failureReason && (
              <Descriptions.Item label="Lý do lỗi" span={2}>
                <Text type="danger">{payment.failureReason}</Text>
              </Descriptions.Item>
            )}
          </Descriptions>

          <Divider />

          <Descriptions title="Đơn hàng liên kết" bordered column={isMobile ? 1 : 2} size="small">
            <Descriptions.Item label="Mã đơn hàng">
              <Text strong>{payment.orderCode}</Text>
            </Descriptions.Item>
            <Descriptions.Item label="Khách hàng">
              {payment.customerName}
            </Descriptions.Item>
          </Descriptions>

          <Divider />

          <Title level={5}>Lịch sử sự kiện (Audit Log)</Title>
          <div style={{ marginTop: 16 }}>
            <PaymentHistoryTimeline paymentId={payment.id} />
          </div>
        </div>
      )}
    </Drawer>
  );
};

export default PaymentDetailDrawer;
