import React from 'react';
import { Row, Col, Card, Statistic, Table, Spin, Alert, Empty } from 'antd';
import { DollarOutlined, ShoppingCartOutlined, LineChartOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useGetRevenueReportQuery } from '../../../features/reports/reportApi';
import type { ReportDateRangeQuery, RevenueDataPoint } from '../../../features/reports/types';

interface RevenueTabProps {
  filter: ReportDateRangeQuery;
}

export const RevenueTab: React.FC<RevenueTabProps> = ({ filter }) => {
  const { data, isLoading, error } = useGetRevenueReportQuery(filter);

  if (isLoading) {
    return <div style={{ textAlign: 'center', padding: '50px' }}><Spin size="large" /></div>;
  }

  if (error) {
    return <Alert message="Lỗi" description="Không thể tải dữ liệu báo cáo doanh thu." type="error" showIcon />;
  }

  const dataPoints = data?.dataPoints || [];
  const maxRevenue = Math.max(...dataPoints.map((d) => d.revenue), 1);

  const columns: ColumnsType<RevenueDataPoint> = [
    {
      title: 'Kỳ (Thời gian)',
      dataIndex: 'period',
      key: 'period',
      render: (val: string) => <strong>{val}</strong>,
    },
    {
      title: 'Doanh thu (₫)',
      dataIndex: 'revenue',
      key: 'revenue',
      align: 'right',
      render: (val: number) => val.toLocaleString('vi-VN') + ' ₫',
      sorter: (a, b) => a.revenue - b.revenue,
    },
    {
      title: 'Số đơn hàng',
      dataIndex: 'orderCount',
      key: 'orderCount',
      align: 'center',
      sorter: (a, b) => a.orderCount - b.orderCount,
    },
    {
      title: 'Doanh thu TB / Đơn (₫)',
      key: 'avgOrder',
      align: 'right',
      render: (_, record) => {
        const avg = record.orderCount > 0 ? Math.round(record.revenue / record.orderCount) : 0;
        return avg.toLocaleString('vi-VN') + ' ₫';
      },
    },
  ];

  return (
    <div>
      {/* KPI Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}>
          <Card bordered={false} style={{ background: '#f6ffed', border: '1px solid #b7eb8f' }}>
            <Statistic
              title="Tổng doanh thu"
              value={data?.totalRevenue || 0}
              precision={0}
              prefix={<DollarOutlined />}
              suffix="₫"
              valueStyle={{ color: '#3f8600', fontWeight: 'bold' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card bordered={false} style={{ background: '#e6f7ff', border: '1px solid #91d5ff' }}>
            <Statistic
              title="Tổng đơn hàng hoàn tất"
              value={data?.totalOrders || 0}
              prefix={<ShoppingCartOutlined />}
              valueStyle={{ color: '#1890ff', fontWeight: 'bold' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card bordered={false} style={{ background: '#fff7e6', border: '1px solid #ffd591' }}>
            <Statistic
              title="Giá trị đơn trung bình (AOV)"
              value={data?.averageOrderValue || 0}
              precision={0}
              prefix={<LineChartOutlined />}
              suffix="₫"
              valueStyle={{ color: '#d46b08', fontWeight: 'bold' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Visual Chart Card */}
      <Card title="Biểu đồ xu hướng doanh thu" style={{ marginBottom: 24 }}>
        {dataPoints.length === 0 ? (
          <Empty description="Không có dữ liệu trong khoảng thời gian đã chọn" />
        ) : (
          <div style={{ overflowX: 'auto', padding: '16px 0' }}>
            <div style={{ display: 'flex', alignItems: 'flex-end', height: 240, gap: 16, minWidth: dataPoints.length * 50, borderBottom: '2px solid #d9d9d9', paddingBottom: 8 }}>
              {dataPoints.map((item, idx) => {
                const heightPercent = Math.max(Math.round((item.revenue / maxRevenue) * 100), 4);
                return (
                  <div
                    key={idx}
                    style={{
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      height: '100%',
                    }}
                  >
                    <div style={{ fontSize: 11, color: '#595959', marginBottom: 4, whiteSpace: 'nowrap' }}>
                      {item.revenue > 0 ? (item.revenue >= 1000000 ? `${(item.revenue / 1000000).toFixed(1)}M` : `${(item.revenue / 1000).toFixed(0)}k`) : '0'}
                    </div>
                    <div
                      title={`${item.period}: ${item.revenue.toLocaleString('vi-VN')} ₫ (${item.orderCount} đơn)`}
                      style={{
                        width: '100%',
                        maxWidth: 36,
                        height: `${heightPercent}%`,
                        backgroundColor: '#1890ff',
                        borderRadius: '4px 4px 0 0',
                        transition: 'height 0.3s ease',
                        cursor: 'pointer',
                      }}
                    />
                    <div style={{ fontSize: 11, color: '#8c8c8c', marginTop: 8, whiteSpace: 'nowrap', transform: dataPoints.length > 10 ? 'rotate(-30deg)' : 'none' }}>
                      {item.period}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Card>

      {/* Details Table */}
      <Card title="Chi tiết doanh thu theo kỳ">
        <Table<RevenueDataPoint>
          rowKey="period"
          columns={columns}
          dataSource={dataPoints}
          pagination={{ pageSize: 10 }}
        />
      </Card>
    </div>
  );
};
