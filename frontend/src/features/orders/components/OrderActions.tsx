import React from 'react';
import { Button, Popconfirm, message } from 'antd';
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
        <Popconfirm
          title="Xác nhận đơn hàng?"
          description="Hành động này sẽ trừ tồn kho. Tiếp tục?"
          onConfirm={() => handleAction('Confirm')}
        >
          <Button size="small" type="primary" loading={isLoading}>
            Xác nhận
          </Button>
        </Popconfirm>
      )}
      {order.allowedActions.includes('Processing') && (
        <Button size="small" type="primary" onClick={() => handleAction('Processing')} loading={isLoading}>
          Xử lý
        </Button>
      )}
      {order.allowedActions.includes('Shipped') && (
        <Button size="small" type="primary" onClick={() => handleAction('Shipped')} loading={isLoading}>
          Giao hàng
        </Button>
      )}
      {order.allowedActions.includes('Complete') && (
        <Popconfirm title="Hoàn thành đơn hàng?" onConfirm={() => handleAction('Complete')}>
          <Button size="small" type="primary" loading={isLoading}>
            Hoàn thành
          </Button>
        </Popconfirm>
      )}
      {order.allowedActions.includes('Cancel') && (
        <Popconfirm
          title="Hủy đơn hàng?"
          description="Bạn có chắc chắn muốn hủy đơn hàng này? Đơn đã xác nhận sẽ được hoàn lại tồn kho."
          onConfirm={() => handleAction('Cancel')}
        >
          <Button size="small" danger loading={isLoading}>
            Hủy
          </Button>
        </Popconfirm>
      )}
    </>
  );
};

export default OrderActions;
