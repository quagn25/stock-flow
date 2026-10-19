import React from 'react';
import { Row, Col, Card, Statistic, Table, Progress, Spin, Alert, Tag } from 'antd';
import {
  ShoppingOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  ExclamationCircleOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useGetSalesOverviewQuery } from '../../../features/reports/reportApi';
import type { ReportDateRangeQuery, OrderStatusBreakdown } from '../../../features/reports/types';

interface SalesOverviewTabProps {
  filter: ReportDateRangeQuery;
}

const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case 'completed':
      return 'success';
    case 'cancelled':
      return 'error';
    case 'pending':
      return 'warning';
    case 'confirmed':
    case 'processing':
    case 'shipped':
      return 'processing';
    default:
      return 'default';
  }
};

const getStatusName = (status: string) => {
  switch (status.toLowerCase()) {
    case 'completed':
      return 'Hoàn tất (Completed)';
    case 'cancelled':
      return 'Đã hủy (Cancelled)';
    case 'pending':
      return 'Chờ xử lý (Pending)';
    case 'confirmed':
      return 'Đã xác nhận (Confirmed)';
    case 'processing':
      return 'Đang xử lý (Processing)';
    case 'shipped':
      return 'Đang giao (Shipped)';
    default:
      return status;
  }
};

export const SalesOverviewTab: React.FC<SalesOverviewTabProps> = ({ filter }) => {
  const { data, isLoading, error } = useGetSalesOverviewQuery(filter);

  if (isLoading) {
    return <div style={{ textAlign: 'center', padding: '50px' }}><Spin size="large" /></div>;
  }

  if (error) {
    return <Alert message="Lỗi" description="Không thể tải dữ liệu tổng quan bán hàng." type="error" showIcon />;
  }

  const columns: ColumnsType<OrderStatusBreakdown> = [
    {
      title: 'Trạng thái đơn hàng',
      dataIndex: 'status',
      key: 'status',
      render: (val: string) => <Tag color={getStatusColor(val)}>{getStatusName(val)}</Tag>,
    },
    {
      title: 'Số lượng đơn',
      dataIndex: 'count',
      key: 'count',
      align: 'center',
      sorter: (a, b) => a.count - b.count,
    },
    {
      title: 'Tỷ lệ (%)',
      dataIndex: 'percentage',
      key: 'percentage',
      render: (val: number) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Progress percent={val} size="small" style={{ width: 150 }} />
          <span>{val}%</span>
        </div>
      ),
      sorter: (a, b) => a.percentage - b.percentage,
    },
  ];

  return (
    <div>
      {/* KPI Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} md={8} lg={4}>
          <Card bordered={false}>
            <Statistic
              title="Tổng đơn hàng"
              value={data?.totalOrders || 0}
              prefix={<ShoppingOutlined />}
              valueStyle={{ fontWeight: 'bold' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8} lg={4}>
          <Card bordered={false} style={{ background: '#f6ffed' }}>
            <Statistic
              title="Hoàn tất"
              value={data?.completedOrders || 0}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#52c41a', fontWeight: 'bold' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8} lg={4}>
          <Card bordered={false} style={{ background: '#fffbe6' }}>
            <Statistic
              title="Chờ xử lý"
              value={data?.pendingOrders || 0}
              prefix={<ClockCircleOutlined />}
              valueStyle={{ color: '#faad14', fontWeight: 'bold' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8} lg={4}>
          <Card bordered={false} style={{ background: '#fff1f0' }}>
            <Statistic
              title="Đã hủy"
              value={data?.cancelledOrders || 0}
              prefix={<CloseCircleOutlined />}
              valueStyle={{ color: '#ff4d4f', fontWeight: 'bold' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8} lg={4}>
          <Card bordered={false}>
            <Statistic
              title="Tỷ lệ hủy đơn"
              value={data?.cancellationRate || 0}
              precision={1}
              prefix={<ExclamationCircleOutlined />}
              suffix="%"
              valueStyle={{ color: (data?.cancellationRate || 0) > 10 ? '#cf1322' : '#389e0d', fontWeight: 'bold' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8} lg={4}>
          <Card bordered={false} style={{ background: '#e6f7ff' }}>
            <Statistic
              title="Tổng doanh thu"
              value={data?.totalRevenue || 0}
              precision={0}
              prefix={<DollarOutlined />}
              suffix="₫"
              valueStyle={{ color: '#1890ff', fontWeight: 'bold' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Status Breakdown Table */}
      <Card title="Phân bổ trạng thái đơn hàng">
        <Table<OrderStatusBreakdown>
          rowKey="status"
          columns={columns}
          dataSource={data?.statusBreakdown || []}
          pagination={false}
        />
      </Card>
    </div>
  );
};
