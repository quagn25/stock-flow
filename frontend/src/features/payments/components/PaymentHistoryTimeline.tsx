import React from 'react';
import { Timeline, Typography, Spin, Empty, Tag } from 'antd';
import { useGetPaymentHistoryQuery } from '../paymentApi';
import type { PaymentEventType } from '../types';

const { Text } = Typography;

interface Props {
  paymentId: number;
}

const eventColorMap: Record<PaymentEventType, string> = {
  Created: 'blue',
  Paid: 'green',
  Failed: 'red',
  Refunded: 'purple',
  WebhookReceived: 'cyan',
};

const PaymentHistoryTimeline: React.FC<Props> = ({ paymentId }) => {
  const { data: events, isLoading, isError } = useGetPaymentHistoryQuery(paymentId, {
    skip: !paymentId,
  });

  if (isLoading) {
    return (
      <div style={{ textAlign: 'center', padding: 24 }}>
        <Spin size="default" />
      </div>
    );
  }

  if (isError || !events || events.length === 0) {
    return <Empty description="Chưa có lịch sử giao dịch." image={Empty.PRESENTED_IMAGE_SIMPLE} />;
  }

  return (
    <Timeline
      items={events.map((e) => ({
        color: eventColorMap[e.eventType] || 'gray',
        children: (
          <div style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: 4 }}>
              <Tag color={eventColorMap[e.eventType] || 'default'}>{e.eventType}</Tag>
              <Text strong>{e.provider}</Text>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {new Date(e.occurredAt).toLocaleString('vi-VN')}
              </Text>
            </div>
            <div>
              {e.previousStatus && (
                <Text type="secondary">{e.previousStatus} ➔ </Text>
              )}
              <Text strong>{e.newStatus}</Text>
              {' - '}
              <Text type="success">{e.amount.toLocaleString('vi-VN')} đ</Text>
            </div>
            {e.referenceCode && (
              <div>
                <Text type="secondary">Mã đối chiếu: </Text>
                <Text code>{e.referenceCode}</Text>
              </div>
            )}
            {e.failureReason && (
              <div>
                <Text type="danger">Lý do: {e.failureReason}</Text>
              </div>
            )}
          </div>
        ),
      }))}
    />
  );
};

export default PaymentHistoryTimeline;
