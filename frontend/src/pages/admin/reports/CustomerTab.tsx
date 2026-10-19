import React, { useState } from 'react';
import { Row, Col, Card, Statistic, Table, Spin, Alert, Select, Space, Typography, Tag } from 'antd';
import {
  TeamOutlined,
  UserAddOutlined,
  ShoppingOutlined,
  CrownOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useGetCustomerInsightsQuery } from '../../../features/reports/reportApi';
import type { ReportDateRangeQuery, TopCustomerItem } from '../../../features/reports/types';

const { Text } = Typography;

interface CustomerTabProps {
  filter: ReportDateRangeQuery;
}

export const CustomerTab: React.FC<CustomerTabProps> = ({ filter }) => {
  const [topCount, setTopCount] = useState<number>(10);
  const { data, isLoading, error } = useGetCustomerInsightsQuery({
    ...filter,
    top: topCount,
  });

  if (isLoading) {
    return <div style={{ textAlign: 'center', padding: '50px' }}><Spin size="large" /></div>;
  }

  if (error) {
    return <Alert message="Lỗi" description="Không thể tải dữ liệu phân tích khách hàng." type="error" showIcon />;
  }

  const columns: ColumnsType<TopCustomerItem> = [
    {
      title: 'Hạng',
      key: 'rank',
      width: 80,
      align: 'center',
      render: (_, __, index) => {
        if (index === 0) return <Tag color="gold" icon={<CrownOutlined />}>VIP #1</Tag>;
        if (index === 1) return <Tag color="silver">#2</Tag>;
        if (index === 2) return <Tag color="#cd7f32">#3</Tag>;
        return <Text type="secondary">#{index + 1}</Text>;
      },
    },
    {
      title: 'Tên khách hàng',
      dataIndex: 'customerName',
      key: 'customerName',
      render: (val: string, record) => (
        <div>
          <div style={{ fontWeight: 600 }}>{val}</div>
          <Text type="secondary" style={{ fontSize: 12 }}>ID: #{record.customerId}</Text>
        </div>
      ),
    },
    {
      title: 'Số đơn hàng đã mua',
      dataIndex: 'orderCount',
      key: 'orderCount',
      align: 'center',
      sorter: (a, b) => a.orderCount - b.orderCount,
    },
    {
      title: 'Tổng chi tiêu (₫)',
      dataIndex: 'totalSpent',
      key: 'totalSpent',
      align: 'right',
      render: (val: number) => <strong style={{ color: '#3f8600' }}>{val.toLocaleString('vi-VN')} ₫</strong>,
      sorter: (a, b) => a.totalSpent - b.totalSpent,
    },
  ];

  return (
    <div>
      {/* KPI Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}>
          <Card bordered={false} style={{ background: '#e6f7ff' }}>
            <Statistic
              title="Tổng số khách hàng"
              value={data?.totalCustomers || 0}
              prefix={<TeamOutlined />}
              valueStyle={{ color: '#1890ff', fontWeight: 'bold' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card bordered={false} style={{ background: '#f6ffed' }}>
            <Statistic
              title="Khách hàng mới trong kỳ"
              value={data?.newCustomersInPeriod || 0}
              prefix={<UserAddOutlined />}
              valueStyle={{ color: '#52c41a', fontWeight: 'bold' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card bordered={false} style={{ background: '#fff7e6' }}>
            <Statistic
              title="Đơn hàng TB / Khách hàng"
              value={data?.averageOrdersPerCustomer || 0}
              precision={2}
              prefix={<ShoppingOutlined />}
              valueStyle={{ color: '#fa8c16', fontWeight: 'bold' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Top Customers Table */}
      <Card
        title="Top khách hàng thân thiết có chi tiêu cao nhất"
        extra={
          <Space>
            <Text strong>Hiển thị:</Text>
            <Select
              value={topCount}
              onChange={(val) => setTopCount(val)}
              style={{ width: 110 }}
              options={[
                { value: 5, label: 'Top 5' },
                { value: 10, label: 'Top 10' },
                { value: 20, label: 'Top 20' },
                { value: 50, label: 'Top 50' },
              ]}
            />
          </Space>
        }
      >
        <Table<TopCustomerItem>
          rowKey="customerId"
          columns={columns}
          dataSource={data?.topCustomers || []}
          pagination={{ pageSize: 10 }}
        />
      </Card>
    </div>
  );
};
