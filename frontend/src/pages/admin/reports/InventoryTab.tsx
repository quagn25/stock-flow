import React, { useState } from 'react';
import { Row, Col, Card, Statistic, Table, Spin, Alert, Tag, Radio, Space } from 'antd';
import {
  InboxOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  CloseCircleOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useGetInventoryReportQuery } from '../../../features/reports/reportApi';
import type { InventoryStatusItem } from '../../../features/reports/types';

export const InventoryTab: React.FC = () => {
  const { data, isLoading, error } = useGetInventoryReportQuery();
  const [statusFilter, setStatusFilter] = useState<string>('all');

  if (isLoading) {
    return <div style={{ textAlign: 'center', padding: '50px' }}><Spin size="large" /></div>;
  }

  if (error) {
    return <Alert message="Lỗi" description="Không thể tải dữ liệu báo cáo tồn kho." type="error" showIcon />;
  }

  const items = data?.items || [];
  const filteredItems = items.filter((item) => {
    if (statusFilter === 'all') return true;
    return item.stockStatus.toLowerCase() === statusFilter.toLowerCase();
  });

  const columns: ColumnsType<InventoryStatusItem> = [
    {
      title: 'Tên sản phẩm',
      dataIndex: 'productName',
      key: 'productName',
      render: (val: string, record) => (
        <div>
          <div style={{ fontWeight: 600 }}>{val}</div>
          <span style={{ fontSize: 12, color: '#8c8c8c' }}>SKU: {record.sku}</span>
        </div>
      ),
    },
    {
      title: 'Số lượng trong kho',
      dataIndex: 'currentQuantity',
      key: 'currentQuantity',
      align: 'right',
      render: (val: number, record) => {
        let color = '#389e0d';
        if (record.stockStatus === 'OutOfStock') color = '#cf1322';
        else if (record.stockStatus === 'Low') color = '#d46b08';
        return <strong style={{ color, fontSize: 15 }}>{val.toLocaleString('vi-VN')}</strong>;
      },
      sorter: (a, b) => a.currentQuantity - b.currentQuantity,
    },
    {
      title: 'Định mức tối thiểu',
      dataIndex: 'minimumStock',
      key: 'minimumStock',
      align: 'right',
      render: (val: number) => val.toLocaleString('vi-VN'),
      sorter: (a, b) => a.minimumStock - b.minimumStock,
    },
    {
      title: 'Tình trạng tồn kho',
      dataIndex: 'stockStatus',
      key: 'stockStatus',
      align: 'center',
      render: (status: string) => {
        if (status === 'OutOfStock') {
          return <Tag color="error" icon={<CloseCircleOutlined />}>Hết hàng</Tag>;
        }
        if (status === 'Low') {
          return <Tag color="warning" icon={<WarningOutlined />}>Sắp hết hàng</Tag>;
        }
        return <Tag color="success" icon={<CheckCircleOutlined />}>Tồn kho tốt</Tag>;
      },
    },
  ];

  return (
    <div>
      {/* KPI Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} md={6}>
          <Card bordered={false}>
            <Statistic
              title="Tổng sản phẩm"
              value={data?.totalProducts || 0}
              prefix={<InboxOutlined />}
              valueStyle={{ fontWeight: 'bold' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card bordered={false} style={{ background: '#f6ffed' }}>
            <Statistic
              title="Tồn kho an toàn"
              value={data?.healthyStockCount || 0}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#52c41a', fontWeight: 'bold' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card bordered={false} style={{ background: '#fffbe6' }}>
            <Statistic
              title="Sắp hết hàng (Low Stock)"
              value={data?.lowStockCount || 0}
              prefix={<WarningOutlined />}
              valueStyle={{ color: '#faad14', fontWeight: 'bold' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card bordered={false} style={{ background: '#fff1f0' }}>
            <Statistic
              title="Hết hàng (Out of Stock)"
              value={data?.outOfStockCount || 0}
              prefix={<CloseCircleOutlined />}
              valueStyle={{ color: '#ff4d4f', fontWeight: 'bold' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Filter and Table */}
      <Card
        title="Danh sách theo dõi tồn kho"
        extra={
          <Space>
            <Radio.Group
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              buttonStyle="solid"
            >
              <Radio.Button value="all">Tất cả ({items.length})</Radio.Button>
              <Radio.Button value="low">Sắp hết ({data?.lowStockCount || 0})</Radio.Button>
              <Radio.Button value="outofstock">Hết hàng ({data?.outOfStockCount || 0})</Radio.Button>
              <Radio.Button value="healthy">An toàn ({data?.healthyStockCount || 0})</Radio.Button>
            </Radio.Group>
          </Space>
        }
      >
        <Table<InventoryStatusItem>
          rowKey="productId"
          columns={columns}
          dataSource={filteredItems}
          pagination={{ pageSize: 10 }}
        />
      </Card>
    </div>
  );
};
