import React, { useState } from 'react';
import { Row, Col, Card, Spin, Button, Tag, Space, Tooltip, Avatar } from 'antd';
import {
  ShoppingCartOutlined,
  CheckCircleOutlined,
  UserOutlined,
  DollarOutlined,
  ArrowRightOutlined,
  ShoppingOutlined,
  FileTextOutlined,
  BarChartOutlined,
  SyncOutlined,
  WarningOutlined,
  ClockCircleOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { useGetMetricsQuery } from '../dashboardApi';
import { useGetRevenueReportQuery, useGetTopProductsQuery } from '../../reports/reportApi';
import { useGetAdminOrdersQuery } from '../../orders/orderApi';
import { useGetLowStockAlertsQuery } from '../../inventory/inventoryApi';
import { useAppSelector } from '../../../store/hooks';
import { useTheme } from '../../../context/ThemeContext';
import type { GroupByPeriod } from '../../reports/types';

export const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);
  const { isDark } = useTheme();
  const [chartPeriod, setChartPeriod] = useState<GroupByPeriod>('Day');

  // Queries
  const { data: metrics, isLoading: isMetricsLoading, refetch: refetchMetrics } = useGetMetricsQuery();
  const { data: revenueReport, isLoading: isRevenueLoading } = useGetRevenueReportQuery({ groupBy: chartPeriod });
  const { data: topProductsReport, isLoading: isTopLoading } = useGetTopProductsQuery({ top: 5 });
  const { data: recentOrdersData, isLoading: isOrdersLoading } = useGetAdminOrdersQuery({ pageSize: 5 });
  const { data: lowStockData } = useGetLowStockAlertsQuery({ pageSize: 5 });

  const completed = metrics?.completedOrders || 0;
  const processing = metrics?.processingOrders || 0;
  const pending = metrics?.pendingOrders || 0;
  const totalCalculatedOrders = completed + processing + pending;

  // Percentages for segmented progress bar
  const totalOrderSlots = Math.max(totalCalculatedOrders, 1);
  const completedPct = Math.round((completed / totalOrderSlots) * 100);
  const processingPct = Math.round((processing / totalOrderSlots) * 100);
  const pendingPct = Math.max(0, 100 - completedPct - processingPct);

  // Theme-aware color palette (Craft-grade contrast & restraint)
  const colors = {
    cardBg: isDark ? '#111827' : '#ffffff',
    cardBorder: isDark ? '1px solid #1f2937' : '1px solid #e2e8f0',
    headerBg: isDark ? '#1a2234' : '#f8fafc',
    textMain: isDark ? '#f8fafc' : '#0f172a',
    textMuted: isDark ? '#94a3b8' : '#64748b',
    itemBg: isDark ? '#1f2937' : '#f8fafc',
    itemHover: isDark ? '#374151' : '#f1f5f9',
    divider: isDark ? '#1f2937' : '#f1f5f9',
    metricBg: isDark ? '#1a2234' : '#f8fafc',
    metricBorder: isDark ? '1px solid #2d3748' : '1px solid #e2e8f0',
  };

  const getOrderStatusTag = (status: string) => {
    switch (status) {
      case 'Pending':
        return <Tag color="warning" style={{ borderRadius: 6, padding: '2px 8px', fontWeight: 600, fontSize: 11 }}>Chờ duyệt</Tag>;
      case 'Processing':
        return <Tag color="processing" style={{ borderRadius: 6, padding: '2px 8px', fontWeight: 600, fontSize: 11 }}>Đang xử lý</Tag>;
      case 'Shipped':
        return <Tag color="cyan" style={{ borderRadius: 6, padding: '2px 8px', fontWeight: 600, fontSize: 11 }}>Đang giao</Tag>;
      case 'Completed':
        return <Tag color="success" style={{ borderRadius: 6, padding: '2px 8px', fontWeight: 600, fontSize: 11 }}>Hoàn thành</Tag>;
      case 'Cancelled':
        return <Tag color="error" style={{ borderRadius: 6, padding: '2px 8px', fontWeight: 600, fontSize: 11 }}>Đã hủy</Tag>;
      default:
        return <Tag style={{ borderRadius: 6, padding: '2px 8px', fontWeight: 600, fontSize: 11 }}>{status}</Tag>;
    }
  };

  const dataPoints = revenueReport?.dataPoints || [];
  const maxRevenue = Math.max(...dataPoints.map((d) => d.revenue), 100000);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, paddingBottom: 32 }}>
      {/* 1. Header Action Bar */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: colors.textMain, margin: 0, letterSpacing: '-0.02em' }}>
              Trung tâm Điều hành & Vận hành
            </h1>
            <Tag color="success" style={{ borderRadius: 6, fontWeight: 700, fontSize: 11, border: 'none' }}>
              Hệ thống trực tuyến
            </Tag>
          </div>
          <p style={{ margin: '4px 0 0 0', color: colors.textMuted, fontSize: 13.5 }}>
            Xin chào, <strong>{user?.fullName || 'Quản trị viên'}</strong>. Theo dõi số liệu bán hàng và kho vận theo thời gian thực.
          </p>
        </div>

        <Space size={10} wrap>
          <Button
            icon={<SyncOutlined />}
            onClick={() => refetchMetrics()}
            style={{
              height: 38,
              borderRadius: 8,
              borderColor: isDark ? '#374151' : '#e2e8f0',
              backgroundColor: colors.cardBg,
              color: colors.textMain,
              fontWeight: 500,
            }}
          >
            Làm mới
          </Button>
          <Button
            icon={<ShoppingOutlined />}
            onClick={() => navigate('/admin/inventory')}
            style={{
              height: 38,
              borderRadius: 8,
              borderColor: isDark ? '#374151' : '#e2e8f0',
              backgroundColor: colors.cardBg,
              color: colors.textMain,
              fontWeight: 500,
            }}
          >
            Kho hàng
          </Button>
          <Button
            type="primary"
            icon={<ShoppingCartOutlined />}
            onClick={() => navigate('/admin/orders')}
            style={{
              height: 38,
              borderRadius: 8,
              backgroundColor: '#059669',
              borderColor: '#059669',
              fontWeight: 600,
            }}
          >
            Quản lý Đơn hàng
          </Button>
          <Button
            icon={<PlusOutlined />}
            onClick={() => navigate('/admin/purchase-orders')}
            style={{
              height: 38,
              borderRadius: 8,
              borderColor: isDark ? '#374151' : '#e2e8f0',
              backgroundColor: colors.cardBg,
              color: colors.textMain,
              fontWeight: 500,
            }}
          >
            Đơn nhập hàng (PO)
          </Button>
        </Space>
      </div>

      {/* 2. 4 Clean Authentic Operational Metric Cards (No glassmorphism, No fake growth percentages) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: 16,
        }}
      >
        {/* Card 1: Doanh thu thực tế */}
        <Card
          bordered={false}
          style={{
            borderRadius: 14,
            backgroundColor: colors.cardBg,
            border: colors.cardBorder,
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
          }}
          bodyStyle={{ padding: '20px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: colors.textMuted }}>Tổng doanh thu hoàn tất</span>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                backgroundColor: isDark ? '#064e3b' : '#ecfdf5',
                color: '#059669',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 16,
              }}
            >
              <DollarOutlined />
            </div>
          </div>
          <div
            style={{
              fontSize: 24,
              fontWeight: 800,
              color: colors.textMain,
              marginTop: 10,
              letterSpacing: '-0.02em',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {isMetricsLoading ? (
              <Spin size="small" />
            ) : (
              `${(metrics?.totalRevenue || 0).toLocaleString('vi-VN')} ₫`
            )}
          </div>
          <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 6 }}>
            Tổng giá trị các đơn hàng giao thành công
          </div>
        </Card>

        {/* Card 2: Đơn đặt hàng */}
        <Card
          bordered={false}
          style={{
            borderRadius: 14,
            backgroundColor: colors.cardBg,
            border: colors.cardBorder,
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
          }}
          bodyStyle={{ padding: '20px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: colors.textMuted }}>Tổng đơn hàng khách đặt</span>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                backgroundColor: isDark ? '#1e3a8a' : '#eff6ff',
                color: '#2563eb',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 16,
              }}
            >
              <ShoppingCartOutlined />
            </div>
          </div>
          <div
            style={{
              fontSize: 24,
              fontWeight: 800,
              color: colors.textMain,
              marginTop: 10,
              letterSpacing: '-0.02em',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {totalCalculatedOrders} <span style={{ fontSize: 14, fontWeight: 500, color: colors.textMuted }}>đơn</span>
          </div>
          <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 6 }}>
            <span style={{ color: '#059669', fontWeight: 600 }}>{completed} hoàn tất</span> • {processing} đang xử lý • {pending} chờ
          </div>
        </Card>

        {/* Card 3: Khách hàng */}
        <Card
          bordered={false}
          style={{
            borderRadius: 14,
            backgroundColor: colors.cardBg,
            border: colors.cardBorder,
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
          }}
          bodyStyle={{ padding: '20px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: colors.textMuted }}>Khách hàng đã đăng ký</span>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                backgroundColor: isDark ? '#312e81' : '#eef2ff',
                color: '#4f46e5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 16,
              }}
            >
              <UserOutlined />
            </div>
          </div>
          <div
            style={{
              fontSize: 24,
              fontWeight: 800,
              color: colors.textMain,
              marginTop: 10,
              letterSpacing: '-0.02em',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {isMetricsLoading ? '...' : (metrics?.totalCustomers || 0).toLocaleString()} <span style={{ fontSize: 14, fontWeight: 500, color: colors.textMuted }}>tài khoản</span>
          </div>
          <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 6 }}>
            Người mua có tài khoản kích hoạt trên hệ thống
          </div>
        </Card>

        {/* Card 4: Tình trạng Kho hàng */}
        <Card
          bordered={false}
          style={{
            borderRadius: 14,
            backgroundColor: colors.cardBg,
            border: colors.cardBorder,
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
          }}
          bodyStyle={{ padding: '20px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: colors.textMuted }}>Tình trạng kho hàng</span>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                backgroundColor: (metrics?.lowStockProducts || 0) > 0 
                  ? (isDark ? '#431407' : '#fff7ed') 
                  : (isDark ? '#064e3b' : '#ecfdf5'),
                color: (metrics?.lowStockProducts || 0) > 0 ? '#ea580c' : '#059669',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 16,
              }}
            >
              {(metrics?.lowStockProducts || 0) > 0 ? <WarningOutlined /> : <CheckCircleOutlined />}
            </div>
          </div>
          <div
            style={{
              fontSize: 24,
              fontWeight: 800,
              color: (metrics?.lowStockProducts || 0) > 0 ? '#ea580c' : '#059669',
              marginTop: 10,
              letterSpacing: '-0.02em',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {(metrics?.lowStockProducts || 0) > 0 ? `${metrics?.lowStockProducts} cảnh báo` : 'An toàn'}
          </div>
          <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 6 }}>
            {(metrics?.lowStockProducts || 0) > 0 
              ? 'Có sản phẩm dưới định mức tồn kho tối thiểu' 
              : 'Tất cả sản phẩm đều đủ số lượng tồn'}
          </div>
        </Card>
      </div>

      {/* 3. Main Operational Grid */}
      <Row gutter={[20, 20]}>
        {/* Left Column: Biểu đồ doanh thu chuẩn chỉ & Danh sách đơn gần đây */}
        <Col xs={24} xl={14} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Revenue Chart with Y-Axis and Dotted Guidelines */}
          <Card
            bordered={false}
            style={{
              borderRadius: 14,
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
              border: colors.cardBorder,
              backgroundColor: colors.cardBg,
            }}
            bodyStyle={{ padding: '22px 24px' }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, gap: 12 }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: colors.textMain }}>Xu hướng Doanh thu</div>
                <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
                  Doanh thu phát sinh theo chu kỳ được ghi nhận từ hệ thống
                </div>
              </div>

              <Space size={8}>
                <div style={{ backgroundColor: isDark ? '#1f2937' : '#f1f5f9', padding: '3px 4px', borderRadius: 8, display: 'flex', gap: 4 }}>
                  <Button
                    size="small"
                    type={chartPeriod === 'Day' ? 'primary' : 'text'}
                    onClick={() => setChartPeriod('Day')}
                    style={{
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 600,
                      backgroundColor: chartPeriod === 'Day' ? (isDark ? '#2563eb' : '#0f172a') : 'transparent',
                    }}
                  >
                    Theo Ngày
                  </Button>
                  <Button
                    size="small"
                    type={chartPeriod === 'Month' ? 'primary' : 'text'}
                    onClick={() => setChartPeriod('Month')}
                    style={{
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 600,
                      backgroundColor: chartPeriod === 'Month' ? (isDark ? '#2563eb' : '#0f172a') : 'transparent',
                    }}
                  >
                    Theo Tháng
                  </Button>
                </div>
                <Button
                  size="small"
                  icon={<BarChartOutlined />}
                  onClick={() => navigate('/admin/reports')}
                  style={{ borderRadius: 6, fontSize: 12, borderColor: isDark ? '#374151' : '#e2e8f0', color: colors.textMain }}
                >
                  Báo cáo chi tiết
                </Button>
              </Space>
            </div>

            {isRevenueLoading ? (
              <div style={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Spin tip="Đang tải dữ liệu biểu đồ..." />
              </div>
            ) : dataPoints.length === 0 ? (
              <div style={{ height: 200, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: colors.textMuted }}>
                <BarChartOutlined style={{ fontSize: 36, marginBottom: 8, opacity: 0.5 }} />
                <span style={{ fontSize: 13 }}>Chưa có giao dịch phát sinh trong chu kỳ này.</span>
              </div>
            ) : (
              <div>
                {/* Chart Box with Y-axis guide labels and gridlines */}
                <div style={{ position: 'relative', height: 200, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  {/* Guideline 1: 100% */}
                  <div style={{ display: 'flex', alignItems: 'center', width: '100%', gap: 8 }}>
                    <span style={{ fontSize: 11, color: colors.textMuted, width: 68, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                      {maxRevenue >= 1000000 ? `${(maxRevenue / 1000000).toFixed(1)}Tr` : `${Math.round(maxRevenue / 1000)}k`}
                    </span>
                    <div style={{ flex: 1, borderTop: `1px dashed ${isDark ? '#374151' : '#e2e8f0'}` }} />
                  </div>

                  {/* Guideline 2: 50% */}
                  <div style={{ display: 'flex', alignItems: 'center', width: '100%', gap: 8 }}>
                    <span style={{ fontSize: 11, color: colors.textMuted, width: 68, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                      {maxRevenue >= 1000000 ? `${(maxRevenue / 2000000).toFixed(1)}Tr` : `${Math.round(maxRevenue / 2000)}k`}
                    </span>
                    <div style={{ flex: 1, borderTop: `1px dashed ${isDark ? '#374151' : '#e2e8f0'}` }} />
                  </div>

                  {/* Guideline 3: 0 */}
                  <div style={{ display: 'flex', alignItems: 'center', width: '100%', gap: 8 }}>
                    <span style={{ fontSize: 11, color: colors.textMuted, width: 68, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                      0 ₫
                    </span>
                    <div style={{ flex: 1, borderTop: `1px solid ${isDark ? '#4b5563' : '#cbd5e1'}` }} />
                  </div>

                  {/* Bars Layer Overlay */}
                  <div
                    style={{
                      position: 'absolute',
                      left: 76,
                      right: 0,
                      top: 10,
                      bottom: 0,
                      display: 'flex',
                      alignItems: 'flex-end',
                      gap: 12,
                    }}
                  >
                    {dataPoints.map((item, idx) => {
                      const heightPercent = Math.max(Math.round((item.revenue / maxRevenue) * 100), 4);
                      return (
                        <Tooltip
                          key={idx}
                          title={
                            <div style={{ padding: '2px 4px' }}>
                              <div style={{ fontWeight: 700 }}>{item.period}</div>
                              <div>Doanh thu: {item.revenue.toLocaleString('vi-VN')} ₫</div>
                              <div>Số lượng đơn: {item.orderCount}</div>
                            </div>
                          }
                        >
                          <div
                            style={{
                              flex: 1,
                              height: '100%',
                              display: 'flex',
                              alignItems: 'flex-end',
                              justifyContent: 'center',
                              cursor: 'pointer',
                            }}
                          >
                            <div
                              style={{
                                width: '100%',
                                maxWidth: 40,
                                height: `${heightPercent}%`,
                                borderRadius: '4px 4px 0 0',
                                backgroundColor: '#059669',
                                transition: 'height 0.3s ease, background-color 0.2s',
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.backgroundColor = '#10b981';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = '#059669';
                              }}
                            />
                          </div>
                        </Tooltip>
                      );
                    })}
                  </div>
                </div>

                {/* X-axis labels */}
                <div style={{ display: 'flex', marginLeft: 76, gap: 12, marginTop: 8 }}>
                  {dataPoints.map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        flex: 1,
                        textAlign: 'center',
                        fontSize: 11,
                        color: colors.textMuted,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.period.length > 8 ? item.period.slice(5) : item.period}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* Recent Orders List */}
          <Card
            bordered={false}
            style={{
              borderRadius: 14,
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
              border: colors.cardBorder,
              backgroundColor: colors.cardBg,
            }}
            bodyStyle={{ padding: '22px 24px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: colors.textMain }}>Đơn hàng mới nhất</div>
                <div style={{ fontSize: 12, color: colors.textMuted }}>Các đơn mua phát sinh gần đây nhất từ khách hàng</div>
              </div>
              <Button
                type="link"
                onClick={() => navigate('/admin/orders')}
                style={{
                  height: 36,
                  padding: '4px 10px',
                  fontWeight: 600,
                  color: '#059669',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 13,
                }}
              >
                Xem tất cả đơn <ArrowRightOutlined />
              </Button>
            </div>

            {isOrdersLoading ? (
              <div style={{ padding: '30px 0', textAlign: 'center' }}><Spin /></div>
            ) : (recentOrdersData?.items?.length || 0) === 0 ? (
              <div style={{ padding: '30px 0', textAlign: 'center', color: colors.textMuted, fontSize: 13 }}>
                Chưa có đơn hàng nào phát sinh trên hệ thống.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {recentOrdersData?.items.map((order) => {
                  const initials = order.customerName
                    ? order.customerName.trim().slice(0, 2).toUpperCase()
                    : 'KH';

                  return (
                    <div
                      key={order.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '12px 16px',
                        borderRadius: 10,
                        backgroundColor: colors.itemBg,
                        border: `1px solid ${colors.divider}`,
                        transition: 'background 0.2s',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                        <Avatar
                          style={{
                            backgroundColor: isDark ? '#374151' : '#e2e8f0',
                            color: isDark ? '#f8fafc' : '#1e293b',
                            fontWeight: 700,
                            fontSize: 12,
                            flexShrink: 0,
                          }}
                        >
                          {initials}
                        </Avatar>
                        <div style={{ overflow: 'hidden' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontWeight: 600, color: colors.textMain, fontSize: 13.5 }}>
                              {order.customerName || 'Khách vãng lai'}
                            </span>
                            <span style={{ color: '#0284c7', fontSize: 12, fontWeight: 600 }}>
                              #{order.orderCode}
                            </span>
                          </div>
                          <div style={{ fontSize: 11.5, color: colors.textMuted, display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                            <ClockCircleOutlined style={{ fontSize: 11 }} />
                            <span>{dayjs(order.createdAt).format('HH:mm - DD/MM/YYYY')}</span>
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
                        {getOrderStatusTag(order.status)}
                        <span
                          style={{
                            fontWeight: 700,
                            color: colors.textMain,
                            fontSize: 14,
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {order.totalAmount.toLocaleString('vi-VN')} ₫
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </Col>

        {/* Right Column: Tiến độ xử lý đơn hàng + Top sản phẩm + Cảnh báo kho */}
        <Col xs={24} xl={10} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Order Fulfillment Progress */}
          <Card
            bordered={false}
            style={{
              borderRadius: 14,
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
              border: colors.cardBorder,
              backgroundColor: colors.cardBg,
            }}
            bodyStyle={{ padding: '22px 24px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: colors.textMain }}>Tiến độ xử lý đơn hàng</div>
                <div style={{ fontSize: 12, color: colors.textMuted }}>Tổng số {totalCalculatedOrders} đơn phát sinh</div>
              </div>
              <Button
                type="link"
                onClick={() => navigate('/admin/orders')}
                style={{
                  height: 36,
                  padding: '4px 8px',
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#059669',
                }}
              >
                Chi tiết →
              </Button>
            </div>

            {/* Segmented Progress Bar */}
            <div
              style={{
                height: 10,
                borderRadius: 5,
                backgroundColor: isDark ? '#1f2937' : '#e2e8f0',
                display: 'flex',
                overflow: 'hidden',
                margin: '14px 0 16px 0',
              }}
            >
              <div
                style={{
                  width: `${completedPct}%`,
                  backgroundColor: '#059669',
                  transition: 'width 0.4s',
                }}
              />
              <div
                style={{
                  width: `${processingPct}%`,
                  backgroundColor: '#2563eb',
                  transition: 'width 0.4s',
                }}
              />
              <div
                style={{
                  width: `${pendingPct}%`,
                  backgroundColor: '#d97706',
                  transition: 'width 0.4s',
                }}
              />
            </div>

            {/* Progress Legends */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#059669' }} />
                <span style={{ color: colors.textMuted }}>Hoàn thành ({completed})</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#2563eb' }} />
                <span style={{ color: colors.textMuted }}>Đang xử lý ({processing})</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#d97706' }} />
                <span style={{ color: colors.textMuted }}>Chờ duyệt ({pending})</span>
              </div>
            </div>
          </Card>

          {/* Top Selling Products */}
          <Card
            bordered={false}
            style={{
              borderRadius: 14,
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
              border: colors.cardBorder,
              backgroundColor: colors.cardBg,
            }}
            bodyStyle={{ padding: '22px 24px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: colors.textMain }}>Top sản phẩm bán chạy</div>
                <div style={{ fontSize: 12, color: colors.textMuted }}>Dẫn đầu về doanh thu và số lượng bán</div>
              </div>
              <Button
                type="link"
                onClick={() => navigate('/admin/products')}
                style={{
                  height: 36,
                  padding: '4px 8px',
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#059669',
                }}
              >
                Tất cả →
              </Button>
            </div>

            {isTopLoading ? (
              <div style={{ padding: '30px 0', textAlign: 'center' }}><Spin /></div>
            ) : (topProductsReport?.products?.length || 0) === 0 ? (
              <div style={{ padding: '24px 0', textAlign: 'center', color: colors.textMuted, fontSize: 13 }}>
                Chưa có dữ liệu sản phẩm hoàn tất giao dịch.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {topProductsReport?.products.map((item, index) => {
                  const rankBadgeBg = index === 0 ? '#fef3c7' : index === 1 ? '#f1f5f9' : index === 2 ? '#ffedd5' : (isDark ? '#1f2937' : '#f8fafc');
                  const rankBadgeColor = index === 0 ? '#b45309' : index === 1 ? '#475569' : index === 2 ? '#c2410c' : colors.textMuted;

                  return (
                    <div
                      key={item.productId}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px 14px',
                        borderRadius: 8,
                        backgroundColor: colors.itemBg,
                        border: `1px solid ${colors.divider}`,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                        <div
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: '50%',
                            backgroundColor: rankBadgeBg,
                            color: rankBadgeColor,
                            fontWeight: 700,
                            fontSize: 11,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {index + 1}
                        </div>
                        <div style={{ overflow: 'hidden' }}>
                          <div style={{ fontWeight: 600, color: colors.textMain, fontSize: 13, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                            {item.productName}
                          </div>
                          <div style={{ fontSize: 11, color: colors.textMuted, marginTop: 1 }}>
                            SKU: {item.sku}
                          </div>
                        </div>
                      </div>

                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <div style={{ fontWeight: 700, color: '#059669', fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>
                          {item.totalRevenue.toLocaleString('vi-VN')} ₫
                        </div>
                        <div style={{ fontSize: 11, color: colors.textMuted, marginTop: 1 }}>
                          {item.totalQuantitySold} đã bán
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Low Stock Alert Card */}
          {(lowStockData?.items?.length || 0) > 0 && (
            <Card
              bordered={false}
              style={{
                borderRadius: 14,
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                border: isDark ? '1px solid #7c2d12' : '1px solid #fed7aa',
                backgroundColor: isDark ? '#1c130d' : '#fffaf5',
              }}
              bodyStyle={{ padding: '20px' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      backgroundColor: isDark ? '#431407' : '#ffedd5',
                      color: '#ea580c',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 16,
                    }}
                  >
                    <WarningOutlined />
                  </div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: isDark ? '#fdba74' : '#9a3412' }}>
                      Cảnh báo tồn kho ({lowStockData?.items.length})
                    </div>
                    <div style={{ fontSize: 11.5, color: isDark ? '#fb923c' : '#c2410c' }}>
                      Sản phẩm chạm hoặc dưới mức tồn an toàn
                    </div>
                  </div>
                </div>

                <Button
                  type="primary"
                  size="small"
                  icon={<FileTextOutlined />}
                  onClick={() => navigate('/admin/purchase-orders')}
                  style={{
                    borderRadius: 6,
                    backgroundColor: '#ea580c',
                    borderColor: '#ea580c',
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  Nhập kho PO
                </Button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
                {lowStockData?.items.slice(0, 3).map((item) => (
                  <div
                    key={item.productId}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 12px',
                      borderRadius: 6,
                      backgroundColor: isDark ? '#2a1a10' : '#ffffff',
                      border: isDark ? '1px solid #431407' : '1px solid #fed7aa',
                      fontSize: 12,
                    }}
                  >
                    <div style={{ overflow: 'hidden' }}>
                      <span style={{ fontWeight: 600, color: isDark ? '#f8fafc' : '#1e293b' }}>
                        {item.productName}
                      </span>
                      <span style={{ color: colors.textMuted, marginLeft: 6 }}>({item.sku})</span>
                    </div>
                    <div style={{ color: '#ea580c', fontWeight: 700, flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
                      Còn {item.quantity} / Tối thiểu {item.minimumStock}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </Col>
      </Row>
    </div>
  );
};

export default AdminDashboard;
