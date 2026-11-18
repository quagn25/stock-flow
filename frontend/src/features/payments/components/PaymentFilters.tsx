import React from 'react';
import { Form, Input, Select, DatePicker, Button, Space } from 'antd';
import type { PaymentListQuery } from '../types';
import type { Dayjs } from 'dayjs';

const { RangePicker } = DatePicker;

interface Props {
  initialValues?: Partial<PaymentListQuery>;
  onFilter: (values: Partial<PaymentListQuery>) => void;
  onReset: () => void;
}

interface FilterFormValues {
  search?: string;
  status?: string;
  method?: string;
  dateRange?: [Dayjs | null, Dayjs | null];
}

const PaymentFilters: React.FC<Props> = ({ initialValues, onFilter, onReset }) => {
  const [form] = Form.useForm<FilterFormValues>();

  const handleFinish = (values: FilterFormValues) => {
    const formatted: Partial<PaymentListQuery> = {
      search: values.search?.trim() || undefined,
      status: (values.status as PaymentListQuery['status']) || undefined,
      method: (values.method as PaymentListQuery['method']) || undefined,
      fromDate: values.dateRange?.[0] ? values.dateRange[0].startOf('day').toISOString() : undefined,
      toDate: values.dateRange?.[1] ? values.dateRange[1].endOf('day').toISOString() : undefined,
    };
    onFilter(formatted);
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
      style={{ marginBottom: 16, display: 'flex', flexWrap: 'wrap', gap: '8px' }}
    >
      <Form.Item name="search">
        <Input placeholder="Mã đơn, mã GD, khách hàng..." allowClear style={{ width: 220 }} />
      </Form.Item>
      <Form.Item name="status">
        <Select placeholder="Trạng thái TT" allowClear style={{ width: 160 }}>
          <Select.Option value="Pending">Chờ thanh toán</Select.Option>
          <Select.Option value="Paid">Đã thanh toán</Select.Option>
          <Select.Option value="Failed">Thất bại</Select.Option>
          <Select.Option value="Refunded">Đã hoàn tiền</Select.Option>
        </Select>
      </Form.Item>
      <Form.Item name="method">
        <Select placeholder="Phương thức" allowClear style={{ width: 160 }}>
          <Select.Option value="COD">COD (Tiền mặt)</Select.Option>
          <Select.Option value="BankTransfer">Chuyển khoản</Select.Option>
          <Select.Option value="VNPay">VNPay</Select.Option>
          <Select.Option value="MoMo">Ví MoMo</Select.Option>
        </Select>
      </Form.Item>
      <Form.Item name="dateRange">
        <RangePicker placeholder={['Từ ngày', 'Đến ngày']} />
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

export default PaymentFilters;
