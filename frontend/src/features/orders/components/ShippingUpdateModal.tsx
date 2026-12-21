import React, { useEffect } from 'react';
import { Modal, Form, Select, Input, DatePicker, Button, message, Space } from 'antd';
import { CarOutlined, QrcodeOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import type { OrderDto } from '../types';
import { useUpdateShippingDetailsMutation } from '../orderApi';

interface ShippingUpdateModalProps {
  visible: boolean;
  order: OrderDto | null;
  onClose: () => void;
  onOpenPrintLabel?: () => void;
}

const CARRIER_OPTIONS = [
  { value: 'Giao Hàng Tiết Kiệm (GHTK)', label: 'Giao Hàng Tiết Kiệm (GHTK)' },
  { value: 'Giao Hàng Nhanh (GHN)', label: 'Giao Hàng Nhanh (GHN)' },
  { value: 'Viettel Post', label: 'Viettel Post' },
  { value: 'Shopee Xpress (SPX)', label: 'Shopee Xpress (SPX)' },
  { value: 'GrabExpress Nông Sản', label: 'GrabExpress Nông Sản' },
  { value: 'Shipper Nội Bộ Vegist', label: 'Shipper Nội Bộ Vegist' },
];

export const ShippingUpdateModal: React.FC<ShippingUpdateModalProps> = ({
  visible,
  order,
  onClose,
  onOpenPrintLabel,
}) => {
  const [form] = Form.useForm();
  const [updateShippingMutation, { isLoading }] = useUpdateShippingDetailsMutation();

  useEffect(() => {
    if (order && visible) {
      form.setFieldsValue({
        carrierName: order.carrierName || 'Giao Hàng Tiết Kiệm (GHTK)',
        trackingCode: order.trackingCode || '',
        estimatedDeliveryDate: order.estimatedDeliveryDate ? dayjs(order.estimatedDeliveryDate) : null,
        shippingNotes: order.shippingNotes || '',
      });
    }
  }, [order, visible, form]);

  if (!order) return null;

  const handleGenerateTrackingCode = () => {
    const carrier = form.getFieldValue('carrierName') || 'GHTK';
    const prefix = carrier.includes('GHN')
      ? 'GHN'
      : carrier.includes('Viettel')
      ? 'VTP'
      : carrier.includes('Grab')
      ? 'GRAB'
      : 'GHTK';
    const randomCode = `${prefix}${Date.now().toString().slice(-8)}`;
    form.setFieldsValue({ trackingCode: randomCode });
  };

  const handleFinish = async (values: {
    carrierName: string;
    trackingCode?: string;
    estimatedDeliveryDate?: { toISOString: () => string };
    shippingNotes?: string;
  }) => {
    try {
      await updateShippingMutation({
        id: order.id,
        data: {
          carrierName: values.carrierName,
          trackingCode: values.trackingCode?.trim() || undefined,
          estimatedDeliveryDate: values.estimatedDeliveryDate
            ? values.estimatedDeliveryDate.toISOString()
            : undefined,
          shippingNotes: values.shippingNotes?.trim() || undefined,
        },
      }).unwrap();

      message.success('Cập nhật thông tin vận chuyển thành công!');
      onClose();

      if (onOpenPrintLabel) {
        onOpenPrintLabel();
      }
    } catch (err: unknown) {
      const error = err as { data?: { description?: string; message?: string } };
      message.error(error?.data?.description || error?.data?.message || 'Lỗi khi cập nhật vận chuyển!');
    }
  };

  return (
    <Modal
      open={visible}
      onCancel={onClose}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <CarOutlined style={{ color: '#2563eb', fontSize: 18 }} />
          <span>Gán Đơn Vị Vận Chuyển & Mã Vận Đơn: {order.orderCode}</span>
        </div>
      }
      footer={null}
      destroyOnClose
    >
      <Form form={form} layout="vertical" onFinish={handleFinish} style={{ marginTop: 16 }}>
        <Form.Item
          name="carrierName"
          label="Đơn vị vận chuyển (Carrier)"
          rules={[{ required: true, message: 'Vui lòng chọn đơn vị vận chuyển!' }]}
        >
          <Select options={CARRIER_OPTIONS} placeholder="Chọn đối tác vận chuyển" />
        </Form.Item>

        <Form.Item label="Mã vận đơn (Tracking Code)" required>
          <Space orientation="horizontal" style={{ width: '100%' }}>
            <Form.Item
              name="trackingCode"
              noStyle
              rules={[{ required: true, message: 'Vui lòng nhập hoặc tạo mã vận đơn!' }]}
            >
              <Input placeholder="Ví dụ: GHTK12345678" style={{ width: 320 }} />
            </Form.Item>
            <Button icon={<QrcodeOutlined />} onClick={handleGenerateTrackingCode}>
              Tạo mã
            </Button>
          </Space>
        </Form.Item>

        <Form.Item name="estimatedDeliveryDate" label="Ngày dự kiến giao hàng">
          <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" placeholder="Chọn ngày giao" />
        </Form.Item>

        <Form.Item name="shippingNotes" label="Ghi chú giao hàng cho Shipper">
          <Input.TextArea
            rows={3}
            placeholder="Ví dụ: Hàng tươi sống giao trước 17h, gọi khách trước khi đến 15 phút..."
          />
        </Form.Item>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 24 }}>
          <Button onClick={onClose} disabled={isLoading}>
            Hủy
          </Button>
          <Button
            type="primary"
            htmlType="submit"
            loading={isLoading}
            style={{ background: '#2563eb', borderColor: '#2563eb' }}
          >
            Lưu & Mở In Tem A6
          </Button>
        </div>
      </Form>
    </Modal>
  );
};
