import React from 'react';
import { Button, message } from 'antd';
import { ConfirmAction } from '../../../components/common';
import type { OrderDto } from '../types';
import {
  useConfirmOrderMutation,
  useStartProcessingOrderMutation,
  useShipOrderMutation,
  useCompleteOrderMutation,
  useCancelOrderMutation,
} from '../orderApi';

interface Props {
  order: OrderDto;
}

const OrderActions: React.FC<Props> = ({ order }) => {
  const [confirmOrder, { isLoading: confirming }] = useConfirmOrderMutation();
  const [processOrder, { isLoading: processing }] = useStartProcessingOrderMutation();
  const [shipOrder, { isLoading: shipping }] = useShipOrderMutation();
  const [completeOrder, { isLoading: completing }] = useCompleteOrderMutation();
  const [cancelOrder, { isLoading: canceling }] = useCancelOrderMutation();

  const handleAction = async (action: string) => {
    try {
      switch (action) {
        case 'Confirm':
          await confirmOrder(order.id).unwrap();
          message.success('Đã xác nhận đơn hàng thành công');
          break;
        case 'Processing':
          await processOrder(order.id).unwrap();
          message.success('Đơn hàng đang được xử lý');
          break;
        case 'Shipped':
          await shipOrder(order.id).unwrap();
          message.success('Đã chuyển đơn hàng sang trạng thái giao hàng');
          break;
        case 'Complete':
          await completeOrder(order.id).unwrap();
          message.success('Đã hoàn thành đơn hàng');
          break;
        case 'Cancel':
          await cancelOrder(order.id).unwrap();
          message.success('Đã hủy đơn hàng');
          break;
      }
    } catch (error: unknown) {
      const err = error as { data?: { message?: string } };
      message.error(err?.data?.message || 'Có lỗi xảy ra');
    }
  };

  const isLoading = confirming || processing || shipping || completing || canceling;

  return (
    <>
      {order.allowedActions.includes('Confirm') && (
        <ConfirmAction
          title="Xác nhận đơn hàng?"
          description="Hành động này sẽ trừ tồn kho. Tiếp tục?"
          onConfirm={() => handleAction('Confirm')}
        >
          <Button size="small" type="primary" loading={isLoading}>
            Xác nhận
          </Button>
        </ConfirmAction>
      )}
      {order.allowedActions.includes('Processing') && (
        <ConfirmAction
          title="Chuyển đơn sang đang xử lý?"
          onConfirm={() => handleAction('Processing')}
        >
          <Button size="small" type="primary" loading={isLoading}>
            Xử lý
          </Button>
        </ConfirmAction>
      )}
      {order.allowedActions.includes('Shipped') && (
        <ConfirmAction
          title="Xác nhận giao hàng?"
          onConfirm={() => handleAction('Shipped')}
        >
          <Button size="small" type="primary" loading={isLoading}>
            Giao hàng
          </Button>
        </ConfirmAction>
      )}
      {order.allowedActions.includes('Complete') && (
        <ConfirmAction title="Hoàn thành đơn hàng?" onConfirm={() => handleAction('Complete')}>
          <Button size="small" type="primary" loading={isLoading}>
            Hoàn thành
          </Button>
        </ConfirmAction>
      )}
      {order.allowedActions.includes('Cancel') && (
        <ConfirmAction
          title="Hủy đơn hàng?"
          description="Bạn có chắc chắn muốn hủy đơn hàng này? Đơn đã xác nhận sẽ được hoàn lại tồn kho."
          danger
          onConfirm={() => handleAction('Cancel')}
        >
          <Button size="small" danger loading={isLoading}>
            Hủy
          </Button>
        </ConfirmAction>
      )}
    </>
  );
};

export default OrderActions;
