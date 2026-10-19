import React from 'react';
import { Row, Col, Card, Statistic, Table, Spin, Alert } from 'antd';
import {
  FileTextOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  ShopOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useGetPurchaseSummaryQuery } from '../../../features/reports/reportApi';
import type { ReportDateRangeQuery, PurchaseBySupplierItem } from '../../../features/reports/types';

interface PurchaseTabProps {
  filter: ReportDateRangeQuery;
}

export const PurchaseTab: React.FC<PurchaseTabProps> = ({ filter }) => {
  const { data, isLoading, error } = useGetPurchaseSummaryQuery(filter);

  if (isLoading) {
    return <div style={{ textAlign: 'center', padding: '50px' }}><Spin size="large" /></div>;
  }

  if (error) {
    return <Alert message="Lỗi" description="Không thể tải dữ liệu báo cáo nhập hàng." type="error" showIcon />;
  }

  const columns: ColumnsType<PurchaseBySupplierItem> = [
    {
      title: 'Nhà cung cấp',
      dataIndex: 'supplierName',
      key: 'supplierName',
      render: (val: string) => (
        <span style={{ fontWeight: 600 }}>
          <ShopOutlined style={{ marginRight: 8, color: '#1890ff' }} />
          {val}
        </span>
      ),
    },
    {
      title: 'Số đơn nhập',
      dataIndex: 'orderCount',
      key: 'orderCount',
      align: 'center',
      sorter: (a, b) => a.orderCount - b.orderCount,
    },
    {
      title: 'Tổng tiền nhập hàng (₫)',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      align: 'right',
      render: (val: number) => <strong style={{ color: '#096dd9' }}>{val.toLocaleString('vi-VN')} ₫</strong>,
      sorter: (a, b) => a.totalAmount - b.totalAmount,
    },
  ];

  return (
    <div>
      {/* KPI Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} md={6}>
          <Card bordered={false}>
            <Statistic
              title="Tổng đơn nhập hàng"
              value={data?.totalPurchaseOrders || 0}
              prefix={<FileTextOutlined />}
              valueStyle={{ fontWeight: 'bold' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card bordered={false} style={{ background: '#f6ffed' }}>
            <Statistic
              title="Đã nhận hàng (Received)"
              value={data?.receivedCount || 0}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#52c41a', fontWeight: 'bold' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card bordered={false} style={{ background: '#fffbe6' }}>
            <Statistic
              title="Đang chờ xử lý"
              value={data?.pendingCount || 0}
              prefix={<ClockCircleOutlined />}
              valueStyle={{ color: '#faad14', fontWeight: 'bold' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card bordered={false} style={{ background: '#e6f7ff' }}>
            <Statistic
              title="Tổng chi phí nhập hàng"
              value={data?.totalPurchaseAmount || 0}
              precision={0}
              prefix={<DollarOutlined />}
              suffix="₫"
              valueStyle={{ color: '#1890ff', fontWeight: 'bold' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Supplier Breakdown Table */}
      <Card title="Phân bổ nhập hàng theo nhà cung cấp">
        <Table<PurchaseBySupplierItem>
          rowKey="supplierId"
          columns={columns}
          dataSource={data?.bySupplier || []}
          pagination={{ pageSize: 10 }}
        />
      </Card>
    </div>
  );
};
