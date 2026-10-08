import React, { useEffect, useState } from 'react';
import { Typography, Row, Col, Card, Statistic, Spin, Alert } from 'antd';
import { 
  UserOutlined, 
  ShoppingCartOutlined, 
  DollarOutlined, 
  ClockCircleOutlined,
  CheckCircleOutlined
} from '@ant-design/icons';
import { dashboardApi, DashboardMetricsDto } from '../../features/dashboard/dashboardApi';

const { Title } = Typography;

const AdminDashboard: React.FC = () => {
  const [metrics, setMetrics] = useState<DashboardMetricsDto | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        setLoading(true);
        const data = await dashboardApi.getMetrics();
        setMetrics(data);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Không thể tải dữ liệu thống kê.');
      } finally {
        setLoading(false);
      }
    };

    fetchMetrics();
  }, []);

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '50px' }}><Spin size="large" /></div>;
  }

  if (error) {
    return <Alert message="Lỗi" description={error} type="error" showIcon />;
  }

  return (
    <div>
      <Title level={2}>Dashboard</Title>
      
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} md={8}>
          <Card bordered={false}>
            <Statistic 
              title="Tổng doanh thu" 
              value={metrics?.totalRevenue || 0} 
              precision={0} 
              prefix={<DollarOutlined />}
              suffix="₫"
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Card bordered={false}>
            <Statistic 
              title="Tổng khách hàng" 
              value={metrics?.totalCustomers || 0} 
              prefix={<UserOutlined />} 
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Card bordered={false}>
            <Statistic 
              title="Đơn hàng chờ xử lý" 
              value={metrics?.pendingOrders || 0} 
              prefix={<ClockCircleOutlined />} 
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Card bordered={false}>
            <Statistic 
              title="Đơn hàng đang xử lý" 
              value={metrics?.processingOrders || 0} 
              prefix={<ShoppingCartOutlined />} 
              valueStyle={{ color: '#13c2c2' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Card bordered={false}>
            <Statistic 
              title="Đơn hàng hoàn thành" 
              value={metrics?.completedOrders || 0} 
              prefix={<CheckCircleOutlined />} 
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default AdminDashboard;
