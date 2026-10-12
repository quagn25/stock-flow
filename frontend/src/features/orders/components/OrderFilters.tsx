import React from 'react';
import { Form, Input, Select, DatePicker, Button, Space } from 'antd';
import type { OrderListQuery } from '../types';

const { RangePicker } = DatePicker;

interface Props {
  initialValues: Partial<OrderListQuery>;
  onFilter: (values: Partial<OrderListQuery>) => void;
  onReset: () => void;
}

const OrderFilters: React.FC<Props> = ({ initialValues, onFilter, onReset }) => {
  const [form] = Form.useForm();

  const handleFinish = (values: any) => {
    const filterValues: Partial<OrderListQuery> = {
      search: values.search,
      status: values.status,
      paymentStatus: values.paymentStatus,
      paymentMethod: values.paymentMethod,
    };

    if (values.dateRange && values.dateRange.length === 2) {
      filterValues.fromDate = values.dateRange[0].toISOString();
      filterValues.toDate = values.dateRange[1].toISOString();
    }

    onFilter(filterValues);
  };

  const handleReset = () => {
    form.resetFields();
    onReset();
  };

  return (
    <Form
      form={form}
      layout="inline"
      initialValues={initialValues}
      onFinish={handleFinish}
      style={{ marginBottom: 16 }}
    >
      <Form.Item name="search">
        <Input placeholder="Mã đơn, tên KH, SĐT..." allowClear />
      </Form.Item>
      <Form.Item name="status">
        <Select placeholder="Trạng thái đơn hàng" allowClear style={{ width: 160 }}>
          <Select.Option value="Pending">Chờ xác nhận</Select.Option>
          <Select.Option value="Confirmed">Đã xác nhận</Select.Option>
          <Select.Option value="Processing">Đang xử lý</Select.Option>
          <Select.Option value="Shipped">Đang giao</Select.Option>
          <Select.Option value="Completed">Hoàn thành</Select.Option>
          <Select.Option value="Cancelled">Đã hủy</Select.Option>
        </Select>
      </Form.Item>
      <Form.Item name="paymentStatus">
        <Select placeholder="Trạng thái TT" allowClear style={{ width: 150 }}>
          <Select.Option value="Pending">Chờ thanh toán</Select.Option>
          <Select.Option value="Paid">Đã thanh toán</Select.Option>
          <Select.Option value="Failed">Thất bại</Select.Option>
          <Select.Option value="Refunded">Đã hoàn tiền</Select.Option>
        </Select>
      </Form.Item>
      <Form.Item name="paymentMethod">
        <Select placeholder="PT thanh toán" allowClear style={{ width: 150 }}>
          <Select.Option value="COD">Thanh toán khi nhận (COD)</Select.Option>
          <Select.Option value="Banking">Chuyển khoản</Select.Option>
          <Select.Option value="Card">Thẻ / Ví điện tử</Select.Option>
        </Select>
      </Form.Item>
      <Form.Item name="dateRange">
        <RangePicker />
      </Form.Item>
      <Form.Item>
        <Space>
          <Button type="primary" htmlType="submit">
            Lọc
          </Button>
          <Button onClick={handleReset}>Xóa lọc</Button>
        </Space>
      </Form.Item>
    </Form>
  );
};

export default OrderFilters;
