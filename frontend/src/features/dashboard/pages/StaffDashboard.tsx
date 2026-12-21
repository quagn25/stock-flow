import React from 'react';
import {
  Row,
  Col,
  Card,
  Statistic,
  Typography,
  Button,
  Tag,
  Table,
  Space,
  Empty,
  Badge,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  ShopOutlined,
  ShoppingCartOutlined,
  InboxOutlined,
  WarningOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  ArrowRightOutlined,
  BarcodeOutlined,
  FileTextOutlined,
  CarOutlined,
  FieldTimeOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';
import { useAppSelector } from '../../../store/hooks';
import { useGetStaffSummaryQuery } from '../dashboardApi';
import { useGetAdminOrdersQuery } from '../../orders/orderApi';
import { useGetLowStockAlertsQuery, useGetExpiringBatchesQuery } from '../../inventory/inventoryApi';
import { useGetProductsQuery } from '../../products/productApi';
import type { OrderDto } from '../../orders/types';
import type { InventoryDto, InventoryBatchDto } from '../../inventory/types';
import { useTheme } from '../../../context/ThemeContext';

dayjs.locale('vi');

const { Title, Text } = Typography;

export const StaffDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);
  const { isDark } = useTheme();

  // Metrics ca trực (chỉ gồm số lượng tác nghiệp, không gồm doanh thu/giá vốn)
  const { data: metrics, isLoading: isMetricsLoading } = useGetStaffSummaryQuery();

  // Đơn hàng mới cần đóng gói / xác nhận (Pending hoặc Confirmed)
  const { data: recentOrdersData, isLoading: isOrdersLoading } = useGetAdminOrdersQuery({
    pageNumber: 1,
    pageSize: 5,
    sortBy: 'CreatedAt',
    sortDirection: 'desc',
  });

  // Cảnh báo tồn kho tối thiểu
  const { data: lowStockData, isLoading: isLowStockLoading } = useGetLowStockAlertsQuery({
    pageNumber: 1,
    pageSize: 5,
  });

  // Lô hàng sắp hết hạn (FEFO ≤ 30 ngày)
  const { data: expiringBatches = [], isLoading: isExpiringLoading } = useGetExpiringBatchesQuery(30);
  const { data: products = [] } = useGetProductsQuery({});
  const productNameMap = React.useMemo(() => {
    const map = new Map<number, string>();
    products.forEach((p) => map.set(p.id, p.name));
    return map;
  }, [products]);

  const getOrderStatusTag = (status: string | number) => {
    const s = String(status ?? '').toLowerCase();
    switch (s) {
      case '1':
      case 'pending':
        return <Tag color="gold">Chờ xác nhận</Tag>;
      case '2':
      case 'confirmed':
        return <Tag color="blue">Đã duyệt (Chờ đóng gói)</Tag>;
      case '3':
      case 'processing':
        return <Tag color="purple">Đang đóng gói</Tag>;
      case '4':
      case 'shipped':
        return <Tag color="cyan">Đang giao hàng</Tag>;
      case '5':
      case 'completed':
        return <Tag color="green">Hoàn tất</Tag>;
      case '6':
      case 'cancelled':
        return <Tag color="red">Đã hủy</Tag>;
      default:
        return <Tag>{status}</Tag>;
    }
  };

  const orderColumns: ColumnsType<OrderDto> = [
    {
      title: 'Mã đơn',
      dataIndex: 'orderCode',
      key: 'orderCode',
      render: (code, record) => (
        <div>
          <Text strong style={{ color: '#0D9468' }}>{code}</Text>
          <div style={{ fontSize: '11px', color: '#94a3b8' }}>
            {dayjs(record.createdAt).format('HH:mm - DD/MM')}
          </div>
        </div>
      ),
    },
    {
      title: 'Khách hàng',
      key: 'customer',
      render: (_, record) => (
        <div>
          <div style={{ fontWeight: 500 }}>{record.recipientName || record.customerName}</div>
          <div style={{ fontSize: '11px', color: '#94a3b8' }}>{record.recipientPhone}</div>
        </div>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status) => getOrderStatusTag(status),
    },
    {
      title: 'Tổng tiền',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      align: 'right',
      render: (val: number) => (
        <Text strong style={{ color: '#0D9468' }}>
          {val.toLocaleString('vi-VN')} ₫
        </Text>
      ),
    },
    {
      title: 'Thao tác',
      key: 'action',
      render: () => (
        <Button
          type="link"
          size="small"
          onClick={() => navigate('/staff/orders')}
          style={{ padding: 0, color: '#0D9468' }}
        >
          Xử lý
        </Button>
      ),
    },
  ];

  const lowStockColumns: ColumnsType<InventoryDto> = [
    {
      title: 'Sản phẩm',
      key: 'product',
      render: (_, record) => (
        <div>
          <Text strong ellipsis style={{ maxWidth: 180, display: 'block' }}>
            {record.productName}
          </Text>
          <Tag color="default" style={{ fontSize: '10.5px' }}>
            SKU: {record.productSKU || record.sku || '-'}
          </Tag>
        </div>
      ),
    },
    {
      title: 'Tồn kho',
      key: 'stock',
      align: 'center',
      render: (_, record) => (
        <div>
          <span style={{ color: '#dc2626', fontWeight: 700, fontSize: '13px' }}>
            {record.quantity}
          </span>
          <span style={{ color: '#94a3b8', fontSize: '11px' }}>
            {' '}/ min {record.minimumStock}
          </span>
        </div>
      ),
    },
    {
      title: 'Cần nhập',
      key: 'action',
      align: 'right',
      render: () => (
        <Button
          type="link"
          size="small"
          onClick={() => navigate('/staff/inventory')}
          style={{ padding: 0 }}
        >
          Kiểm kho
        </Button>
      ),
    },
  ];

  return (
    <div>
      {/* 1. Header Banner Ca Trực */}
      <Card
        style={{
          marginBottom: 24,
          borderRadius: 14,
          background: isDark
            ? 'linear-gradient(135deg, #064e3b 0%, #065f46 100%)'
            : 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)',
          border: 'none',
        }}
        styles={{ body: { padding: '20px 24px' } }}
      >
        <Row justify="space-between" align="middle" gutter={[16, 16]}>
          <Col xs={24} md={14}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <Badge status="processing" color="#10b981" />
              <Tag color="success" style={{ fontWeight: 600, fontSize: 12, padding: '2px 8px' }}>
                Đang trong ca trực
              </Tag>
              <Text type="secondary" style={{ fontSize: 13 }}>
                <ClockCircleOutlined style={{ marginRight: 4 }} />
                {dayjs().format('dddd, DD/MM/YYYY')}
              </Text>
            </div>
            <Title level={3} style={{ margin: 0, color: isDark ? '#f0fdf4' : '#064e3b' }}>
              Xin chào, {user?.fullName || 'Nhân viên ca trực'}!
            </Title>
            <Text style={{ fontSize: 13.5, color: isDark ? '#a7f3d0' : '#047857', marginTop: 4, display: 'block' }}>
              Sẵn sàng phục vụ khách hàng tại quầy và hoàn tất đóng gói các đơn hàng trực tuyến.
            </Text>
          </Col>

          {/* Lối tắt tác vụ nhanh */}
          <Col xs={24} md={10}>
            <Space wrap style={{ justifyContent: 'flex-end', width: '100%' }}>
              <Button
                type="primary"
                size="large"
                icon={<ShopOutlined />}
                onClick={() => navigate('/staff/pos')}
                style={{
                  backgroundColor: '#0D9468',
                  borderRadius: 10,
                  height: 44,
                  fontWeight: 600,
                  boxShadow: '0 4px 12px rgba(13, 148, 104, 0.25)',
                }}
              >
                Mở Quầy POS
              </Button>
              <Button
                size="large"
                icon={<ShoppingCartOutlined />}
                onClick={() => navigate('/staff/orders')}
                style={{ borderRadius: 10, height: 44, fontWeight: 500 }}
              >
                Xử lý Đơn hàng
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {/* 2. Thẻ KPI Ca Trực */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={12} sm={6}>
          <Card
            bordered={false}
            style={{ borderRadius: 12, boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}
            bodyStyle={{ padding: '16px 20px' }}
          >
            <Statistic
              title={<Text type="secondary" style={{ fontSize: 13 }}>Đơn chờ đóng gói</Text>}
              value={metrics?.pendingOrders ?? 0}
              loading={isMetricsLoading}
              valueStyle={{ color: '#d97706', fontWeight: 700, fontSize: 24 }}
              prefix={<ClockCircleOutlined style={{ marginRight: 6 }} />}
            />
          </Card>
        </Col>

        <Col xs={12} sm={6}>
          <Card
            bordered={false}
            style={{ borderRadius: 12, boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}
            bodyStyle={{ padding: '16px 20px' }}
          >
            <Statistic
              title={<Text type="secondary" style={{ fontSize: 13 }}>Đang vận chuyển</Text>}
              value={metrics?.processingOrders ?? 0}
              loading={isMetricsLoading}
              valueStyle={{ color: '#2563eb', fontWeight: 700, fontSize: 24 }}
              prefix={<CarOutlined style={{ marginRight: 6 }} />}
            />
          </Card>
        </Col>

        <Col xs={12} sm={6}>
          <Card
            bordered={false}
            style={{ borderRadius: 12, boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}
            bodyStyle={{ padding: '16px 20px' }}
          >
            <Statistic
              title={<Text type="secondary" style={{ fontSize: 13 }}>Cảnh báo hết hàng</Text>}
              value={metrics?.lowStockProducts ?? 0}
              loading={isMetricsLoading}
              valueStyle={{ color: '#dc2626', fontWeight: 700, fontSize: 24 }}
              prefix={<WarningOutlined style={{ marginRight: 6 }} />}
            />
          </Card>
        </Col>

        <Col xs={12} sm={6}>
          <Card
            bordered={false}
            style={{ borderRadius: 12, boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}
            bodyStyle={{ padding: '16px 20px' }}
          >
            <Statistic
              title={<Text type="secondary" style={{ fontSize: 13 }}>Đơn hoàn tất hôm nay</Text>}
              value={metrics?.completedOrdersToday ?? 0}
              loading={isMetricsLoading}
              valueStyle={{ color: '#0D9468', fontWeight: 700, fontSize: 24 }}
              prefix={<CheckCircleOutlined style={{ marginRight: 6 }} />}
            />
          </Card>
        </Col>
      </Row>

      {/* 3. Bảng Tác Nghiệp Trực Tiếp */}
      <Row gutter={[20, 20]}>
        {/* Cột trái: Đơn hàng cần đóng gói & giao ngay */}
        <Col xs={24} lg={15}>
          <Card
            title={
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 15, fontWeight: 600 }}>
                  <ShoppingCartOutlined style={{ color: '#0D9468', marginRight: 8 }} />
                  Đơn hàng mới cần xử lý
                </span>
                <Button
                  type="link"
                  size="small"
                  onClick={() => navigate('/staff/orders')}
                  style={{ color: '#0D9468' }}
                >
                  Xem tất cả đơn hàng <ArrowRightOutlined />
                </Button>
              </div>
            }
            bordered={false}
            style={{ borderRadius: 12, boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}
            bodyStyle={{ padding: 0 }}
          >
            <Table<OrderDto>
              rowKey="id"
              columns={orderColumns}
              dataSource={recentOrdersData?.items || []}
              loading={isOrdersLoading}
              pagination={false}
              size="middle"
              scroll={{ x: 'max-content' }}
              locale={{
                emptyText: <Empty description="Không có đơn hàng nào cần xử lý lúc này" />,
              }}
            />
          </Card>
        </Col>

        {/* Cột phải: Cảnh báo tồn kho nguy cấp & Lối tắt */}
        <Col xs={24} lg={9}>
          <Card
            title={
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 15, fontWeight: 600 }}>
                  <WarningOutlined style={{ color: '#dc2626', marginRight: 8 }} />
                  Cảnh báo sắp hết hàng
                </span>
                <Button
                  type="link"
                  size="small"
                  onClick={() => navigate('/staff/inventory')}
                  style={{ color: '#dc2626' }}
                >
                  Kiểm kho <ArrowRightOutlined />
                </Button>
              </div>
            }
            bordered={false}
            style={{ borderRadius: 12, marginBottom: 20, boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}
            bodyStyle={{ padding: 0 }}
          >
            <Table<InventoryDto>
              rowKey="productId"
              columns={lowStockColumns}
              dataSource={lowStockData?.items || []}
              loading={isLowStockLoading}
              pagination={false}
              size="middle"
              scroll={{ x: 'max-content' }}
              locale={{
                emptyText: <Empty description="Kho đang đủ an toàn, không có hàng thiếu" />,
              }}
            />
          </Card>

          {/* Lô hàng sắp hết hạn (FEFO) */}
          <Card
            title={
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 15, fontWeight: 600 }}>
                  <FieldTimeOutlined style={{ color: '#d97706', marginRight: 8 }} />
                  Lô sắp hết hạn (≤ 30 ngày)
                </span>
                <Button
                  type="link"
                  size="small"
                  onClick={() => navigate('/staff/inventory')}
                  style={{ color: '#d97706' }}
                >
                  Xem kho <ArrowRightOutlined />
                </Button>
              </div>
            }
            variant="borderless"
            style={{ borderRadius: 12, marginBottom: 20, boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}
            styles={{ body: { padding: 0 } }}
          >
            <Table<InventoryBatchDto>
              rowKey="id"
              dataSource={expiringBatches.slice(0, 5)}
              loading={isExpiringLoading}
              pagination={false}
              size="small"
              scroll={{ x: 'max-content' }}
              locale={{
                emptyText: <Empty description="Không có lô sắp hết hạn trong 30 ngày tới" />,
              }}
              columns={[
                {
                  title: 'Sản phẩm / Lô',
                  key: 'batch',
                  render: (_, b) => (
                    <div>
                      <Text strong ellipsis style={{ maxWidth: 160, display: 'block' }}>
                        {productNameMap.get(b.productId) || `SP #${b.productId}`}
                      </Text>
                      <span style={{ fontSize: 11, color: '#94a3b8' }}>Lô: {b.batchNumber}</span>
                    </div>
                  ),
                },
                {
                  title: 'HSD',
                  dataIndex: 'daysUntilExpiry',
                  key: 'daysUntilExpiry',
                  align: 'right',
                  render: (days: number | null) =>
                    days === null || days === undefined ? (
                      '—'
                    ) : days < 0 ? (
                      <Tag color="red">Quá hạn</Tag>
                    ) : (
                      <Tag color={days <= 7 ? 'red' : 'orange'}>{days} ngày</Tag>
                    ),
                },
              ]}
            />
          </Card>

          {/* Lối tắt tác vụ kho nhanh */}
          <Card
            title={<span style={{ fontSize: 14, fontWeight: 600 }}>Lối tắt tác vụ kho</span>}
            bordered={false}
            style={{ borderRadius: 12, boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}
            bodyStyle={{ padding: '16px' }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Button
                block
                icon={<BarcodeOutlined style={{ color: '#0D9468' }} />}
                onClick={() => navigate('/staff/pos')}
                style={{ textAlign: 'left', height: 40, borderRadius: 8 }}
              >
                Bán hàng & Quét mã vạch (POS)
              </Button>
              <Button
                block
                icon={<InboxOutlined style={{ color: '#2563eb' }} />}
                onClick={() => navigate('/staff/inventory')}
                style={{ textAlign: 'left', height: 40, borderRadius: 8 }}
              >
                Tra cứu Sổ nhật ký giao dịch kho
              </Button>
              <Button
                block
                icon={<FileTextOutlined style={{ color: '#d97706' }} />}
                onClick={() => navigate('/staff/purchase-orders')}
                style={{ textAlign: 'left', height: 40, borderRadius: 8 }}
              >
                Quản lý Đơn nhập hàng (PO)
              </Button>
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default StaffDashboard;
