import React from 'react';
import { Row, Col, Card, Statistic, Table, Progress, Spin, Alert, Tag } from 'antd';
import {
  CreditCardOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useGetPaymentBreakdownQuery } from '../../../features/reports/reportApi';
import type {
  ReportDateRangeQuery,
  PaymentMethodStat,
  PaymentStatusStat,
} from '../../../features/reports/types';

interface PaymentTabProps {
  filter: ReportDateRangeQuery;
}

const getMethodTag = (method: string) => {
  switch (method.toLowerCase()) {
    case 'vnpay':
      return <Tag color="blue">VNPay</Tag>;
    case 'momo':
      return <Tag color="magenta">MoMo</Tag>;
    case 'banktransfer':
      return <Tag color="cyan">Chuyển khoản</Tag>;
    case 'cod':
      return <Tag color="orange">COD</Tag>;
    default:
      return <Tag>{method}</Tag>;
  }
};

const getStatusTag = (status: string) => {
  switch (status.toLowerCase()) {
    case 'paid':
      return <Tag color="success">Đã thanh toán (Paid)</Tag>;
    case 'pending':
      return <Tag color="warning">Chờ thanh toán (Pending)</Tag>;
    case 'failed':
      return <Tag color="error">Thất bại (Failed)</Tag>;
    case 'refunded':
      return <Tag color="purple">Đã hoàn tiền (Refunded)</Tag>;
    default:
      return <Tag>{status}</Tag>;
  }
};

export const PaymentTab: React.FC<PaymentTabProps> = ({ filter }) => {
  const { data, isLoading, error } = useGetPaymentBreakdownQuery(filter);

  if (isLoading) {
    return <div style={{ textAlign: 'center', padding: '50px' }}><Spin size="large" /></div>;
  }

  if (error) {
    return <Alert message="Lỗi" description="Không thể tải dữ liệu báo cáo thanh toán." type="error" showIcon />;
  }

  const methodColumns: ColumnsType<PaymentMethodStat> = [
    {
      title: 'Phương thức',
      dataIndex: 'method',
      key: 'method',
      render: (val: string) => getMethodTag(val),
    },
    {
      title: 'Số giao dịch',
      dataIndex: 'count',
      key: 'count',
      align: 'center',
      sorter: (a, b) => a.count - b.count,
    },
    {
      title: 'Số tiền thành công (₫)',
      dataIndex: 'amount',
      key: 'amount',
      align: 'right',
      render: (val: number) => <strong>{val.toLocaleString('vi-VN')} ₫</strong>,
      sorter: (a, b) => a.amount - b.amount,
    },
    {
      title: 'Tỷ trọng (%)',
      dataIndex: 'percentage',
      key: 'percentage',
      render: (val: number) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Progress percent={val} size="small" style={{ width: 120 }} />
          <span>{val}%</span>
        </div>
      ),
      sorter: (a, b) => a.percentage - b.percentage,
    },
  ];

  const statusColumns: ColumnsType<PaymentStatusStat> = [
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (val: string) => getStatusTag(val),
    },
    {
      title: 'Số giao dịch',
      dataIndex: 'count',
      key: 'count',
      align: 'center',
      sorter: (a, b) => a.count - b.count,
    },
    {
      title: 'Tổng số tiền (₫)',
      dataIndex: 'amount',
      key: 'amount',
      align: 'right',
      render: (val: number) => <strong>{val.toLocaleString('vi-VN')} ₫</strong>,
      sorter: (a, b) => a.amount - b.amount,
    },
  ];

  return (
    <div>
      {/* KPI Card */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12}>
          <Card bordered={false} style={{ background: '#f6ffed', border: '1px solid #b7eb8f' }}>
            <Statistic
              title="Tổng tiền thanh toán thực tế thành công"
              value={data?.totalPaidAmount || 0}
              precision={0}
              prefix={<CheckCircleOutlined />}
              suffix="₫"
              valueStyle={{ color: '#3f8600', fontWeight: 'bold' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12}>
          <Card bordered={false}>
            <Statistic
              title="Số cổng / phương thức thanh toán hỗ trợ"
              value={data?.byMethod?.length || 0}
              prefix={<CreditCardOutlined />}
              valueStyle={{ fontWeight: 'bold' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <Card title="Thống kê theo phương thức thanh toán">
            <Table<PaymentMethodStat>
              rowKey="method"
              columns={methodColumns}
              dataSource={data?.byMethod || []}
              pagination={false}
            />
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card title="Thống kê theo trạng thái giao dịch">
            <Table<PaymentStatusStat>
              rowKey="status"
              columns={statusColumns}
              dataSource={data?.byStatus || []}
              pagination={false}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};
