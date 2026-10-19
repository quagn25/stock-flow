import React, { useState } from 'react';
import { Card, Table, Spin, Alert, Select, Space, Typography, Tag, Progress } from 'antd';
import { TrophyOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useGetTopProductsQuery } from '../../../features/reports/reportApi';
import type { ReportDateRangeQuery, TopProductItem } from '../../../features/reports/types';

const { Text } = Typography;

interface TopProductsTabProps {
  filter: ReportDateRangeQuery;
}

export const TopProductsTab: React.FC<TopProductsTabProps> = ({ filter }) => {
  const [topCount, setTopCount] = useState<number>(10);
  const { data, isLoading, error } = useGetTopProductsQuery({
    ...filter,
    top: topCount,
  });

  if (isLoading) {
    return <div style={{ textAlign: 'center', padding: '50px' }}><Spin size="large" /></div>;
  }

  if (error) {
    return <Alert message="Lỗi" description="Không thể tải dữ liệu top sản phẩm bán chạy." type="error" showIcon />;
  }

  const products = data?.products || [];
  const maxRevenue = Math.max(...products.map((p) => p.totalRevenue), 1);

  const columns: ColumnsType<TopProductItem> = [
    {
      title: 'Hạng',
      key: 'rank',
      width: 80,
      align: 'center',
      render: (_, __, index) => {
        if (index === 0) return <Tag color="gold" icon={<TrophyOutlined />}>#1</Tag>;
        if (index === 1) return <Tag color="silver">#2</Tag>;
        if (index === 2) return <Tag color="#cd7f32">#3</Tag>;
        return <Text type="secondary">#{index + 1}</Text>;
      },
    },
    {
      title: 'Tên sản phẩm',
      dataIndex: 'productName',
      key: 'productName',
      render: (val: string, record) => (
        <div>
          <div style={{ fontWeight: 600 }}>{val}</div>
          <Text type="secondary" style={{ fontSize: 12 }}>SKU: {record.sku}</Text>
        </div>
      ),
    },
    {
      title: 'Số lượng đã bán',
      dataIndex: 'totalQuantitySold',
      key: 'totalQuantitySold',
      align: 'right',
      render: (val: number) => <strong>{val.toLocaleString('vi-VN')}</strong>,
      sorter: (a, b) => a.totalQuantitySold - b.totalQuantitySold,
    },
    {
      title: 'Doanh thu (₫)',
      dataIndex: 'totalRevenue',
      key: 'totalRevenue',
      align: 'right',
      render: (val: number) => (
        <div>
          <div style={{ fontWeight: 600, color: '#3f8600' }}>{val.toLocaleString('vi-VN')} ₫</div>
          <Progress percent={Math.round((val / maxRevenue) * 100)} size="small" showInfo={false} />
        </div>
      ),
      sorter: (a, b) => a.totalRevenue - b.totalRevenue,
    },
    {
      title: 'Số đơn xuất hiện',
      dataIndex: 'orderCount',
      key: 'orderCount',
      align: 'center',
      sorter: (a, b) => a.orderCount - b.orderCount,
    },
  ];

  return (
    <Card
      title="Bảng xếp hạng sản phẩm bán chạy nhất"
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
      <Table<TopProductItem>
        rowKey="productId"
        columns={columns}
        dataSource={products}
        pagination={{ pageSize: 10 }}
      />
    </Card>
  );
};
