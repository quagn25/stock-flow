import React, { useState } from 'react';
import { Row, Col, Card, Spin, Button, Tag, Space, Tooltip, Avatar } from 'antd';
import {
  ShoppingCartOutlined,
  CheckCircleOutlined,
  UserOutlined,
  DollarOutlined,
  ArrowUpOutlined,
  ArrowRightOutlined,
  ShoppingOutlined,
  FileTextOutlined,
  BarChartOutlined,
  SyncOutlined,
  WarningOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { useGetMetricsQuery } from '../../features/dashboard/dashboardApi';
import { useGetRevenueReportQuery, useGetTopProductsQuery } from '../../features/reports/reportApi';
import { useGetAdminOrdersQuery } from '../../features/orders/orderApi';
import { useGetLowStockAlertsQuery } from '../../features/inventory/inventoryApi';
import { useAppSelector } from '../../store/hooks';
import { useTheme } from '../../context/ThemeContext';
import type { GroupByPeriod } from '../../features/reports/types';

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

  // Theme-aware color palette
  const colors = {
    cardBg: isDark ? '#111827' : '#ffffff',
    cardBorder: isDark ? '1px solid #1f2937' : '1px solid #e2e8f0',
    textMain: isDark ? '#f8fafc' : '#0f172a',
    textMuted: isDark ? '#94a3b8' : '#64748b',
    itemBg: isDark ? '#1f2937' : '#f8fafc',
    itemHover: isDark ? '#374151' : '#f1f5f9',
    divider: isDark ? '#1f2937' : '#f1f5f9',
  };

  const getOrderStatusTag = (status: string) => {
    switch (status) {
      case 'Pending':
        return <Tag color="warning" style={{ borderRadius: 12, padding: '1px 8px', fontWeight: 600, fontSize: 11 }}>Chờ duyệt</Tag>;
      case 'Processing':
        return <Tag color="processing" style={{ borderRadius: 12, padding: '1px 8px', fontWeight: 600, fontSize: 11 }}>Đang xử lý</Tag>;
      case 'Shipped':
        return <Tag color="cyan" style={{ borderRadius: 12, padding: '1px 8px', fontWeight: 600, fontSize: 11 }}>Đang giao</Tag>;
      case 'Completed':
        return <Tag color="success" style={{ borderRadius: 12, padding: '1px 8px', fontWeight: 600, fontSize: 11 }}>Hoàn thành</Tag>;
      case 'Cancelled':
        return <Tag color="error" style={{ borderRadius: 12, padding: '1px 8px', fontWeight: 600, fontSize: 11 }}>Đã hủy</Tag>;
      default:
        return <Tag style={{ borderRadius: 12, padding: '1px 8px', fontWeight: 600, fontSize: 11 }}>{status}</Tag>;
    }
  };

  const dataPoints = revenueReport?.dataPoints || [];
  const maxRevenue = Math.max(...dataPoints.map((d) => d.revenue), 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* 1. Header Action Bar */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: colors.textMain, margin: 0, letterSpacing: '-0.5px' }}>
              Ecommerce Command Center
            </h1>
            <Tag color="cyan" style={{ borderRadius: 6, fontWeight: 700, fontSize: 11, border: 'none' }}>
              LIVE
            </Tag>
          </div>
          <p style={{ margin: '4px 0 0 0', color: colors.textMuted, fontSize: 13.5 }}>
            Theo dõi doanh thu, trạng thái đơn hàng và hiệu suất kho hàng theo thời gian thực.
          </p>
        </div>

        <Space size={10} wrap>
          <Button
            icon={<SyncOutlined />}
            onClick={() => refetchMetrics()}
            style={{
              borderRadius: 8,
              borderColor: isDark ? '#374151' : '#e2e8f0',
              backgroundColor: colors.cardBg,
              color: colors.textMain,
            }}
          >
            Làm mới
          </Button>
          <Button
            type="primary"
            icon={<ShoppingOutlined />}
            onClick={() => navigate('/admin/products')}
            style={{
              borderRadius: 8,
              backgroundColor: isDark ? '#1e2937' : '#0f172a',
              borderColor: isDark ? '#374151' : '#0f172a',
              fontWeight: 600,
            }}
          >
            Sản phẩm
          </Button>
          <Button
            type="primary"
            icon={<ShoppingCartOutlined />}
            onClick={() => navigate('/admin/orders')}
            style={{
              borderRadius: 8,
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              borderColor: '#10b981',
              fontWeight: 600,
              boxShadow: '0 4px 12px rgba(16, 185, 129, 0.25)',
            }}
          >
            Xem Đơn Hàng
          </Button>
        </Space>
      </div>

      {/* 2. Top Greeting Banner (Flux Primary Gradient Banner with Frosted Glass Metrics) */}
      <div
        style={{
          position: 'relative',
          borderRadius: 20,
          padding: '28px 32px',
          background: 'linear-gradient(135deg, #059669 0%, #047857 50%, #064e3b 100%)',
          color: '#ffffff',
          overflow: 'hidden',
          boxShadow: '0 12px 30px -8px rgba(5, 150, 105, 0.35)',
        }}
      >
        {/* Subtle background dot pattern */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.1,
            backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.8) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
            pointerEvents: 'none',
          }}
        />

        <div style={{ position: 'relative' }}>
          <div>
            <h2 style={{ fontSize: 26, fontWeight: 800, color: '#ffffff', margin: 0, letterSpacing: '-0.5px' }}>
              Xin chào, {user?.fullName || 'Quản trị viên'}
            </h2>
            <p style={{ margin: '4px 0 0 0', color: 'rgba(255, 255, 255, 0.8)', fontSize: 13.5 }}>
              Dưới đây là tình hình vận hành thương mại và kho vận của hệ thống hôm nay.
            </p>
          </div>

          {/* 4 Frosted Glass Metric Cards inside Banner */}
          <div
            style={{
              marginTop: 24,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 16,
            }}
          >
            {/* Card 1: Revenue */}
            <div
              style={{
                borderRadius: 14,
                backgroundColor: 'rgba(255, 255, 255, 0.12)',
                padding: '16px 18px',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                transition: 'background 0.2s',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <DollarOutlined style={{ color: 'rgba(255, 255, 255, 0.8)', fontSize: 16 }} />
                <span style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255, 255, 255, 0.8)' }}>
                  Tổng doanh thu
                </span>
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#ffffff', marginTop: 8, letterSpacing: '-0.5px' }}>
                {isMetricsLoading ? <Spin style={{ color: '#fff' }} /> : `${(metrics?.totalRevenue || 0).toLocaleString('vi-VN')} ₫`}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                <ArrowUpOutlined style={{ fontSize: 11, color: '#a7f3d0' }} />
                <span style={{ fontSize: 11.5, fontWeight: 700, color: '#a7f3d0' }}>+12.4%</span>
                <span style={{ fontSize: 11.5, color: 'rgba(255, 255, 255, 0.6)' }}>so với tháng trước</span>
              </div>
            </div>

            {/* Card 2: Customers */}
            <div
              style={{
                borderRadius: 14,
                backgroundColor: 'rgba(255, 255, 255, 0.12)',
                padding: '16px 18px',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                transition: 'background 0.2s',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <UserOutlined style={{ color: 'rgba(255, 255, 255, 0.8)', fontSize: 16 }} />
                <span style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255, 255, 255, 0.8)' }}>
                  Khách hàng hoạt động
                </span>
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#ffffff', marginTop: 8, letterSpacing: '-0.5px' }}>
                {isMetricsLoading ? '...' : (metrics?.totalCustomers || 0).toLocaleString()}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                <ArrowUpOutlined style={{ fontSize: 11, color: '#a7f3d0' }} />
                <span style={{ fontSize: 11.5, fontWeight: 700, color: '#a7f3d0' }}>+8.2%</span>
                <span style={{ fontSize: 11.5, color: 'rgba(255, 255, 255, 0.6)' }}>tăng trưởng khách</span>
              </div>
            </div>

            {/* Card 3: Orders */}
            <div
              style={{
                borderRadius: 14,
                backgroundColor: 'rgba(255, 255, 255, 0.12)',
                padding: '16px 18px',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                transition: 'background 0.2s',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShoppingCartOutlined style={{ color: 'rgba(255, 255, 255, 0.8)', fontSize: 16 }} />
                <span style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255, 255, 255, 0.8)' }}>
                  Tổng đơn hàng
                </span>
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#ffffff', marginTop: 8, letterSpacing: '-0.5px' }}>
                {totalCalculatedOrders}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                <span style={{ fontSize: 11.5, color: '#a7f3d0', fontWeight: 600 }}>
                  {completed} hoàn thành
                </span>
                <span style={{ fontSize: 11.5, color: 'rgba(255, 255, 255, 0.6)' }}>• {pending} chờ duyệt</span>
              </div>
            </div>

            {/* Card 4: Inventory Health */}
            <div
              style={{
                borderRadius: 14,
                backgroundColor: 'rgba(255, 255, 255, 0.12)',
                padding: '16px 18px',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                transition: 'background 0.2s',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircleOutlined style={{ color: 'rgba(255, 255, 255, 0.8)', fontSize: 16 }} />
                <span style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255, 255, 255, 0.8)' }}>
                  Trạng thái kho
                </span>
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#ffffff', marginTop: 8, letterSpacing: '-0.5px' }}>
                {(metrics?.lowStockProducts || 0) === 0 ? '100% An toàn' : `${metrics?.lowStockProducts} Cảnh báo`}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                <span style={{ fontSize: 11.5, color: (metrics?.lowStockProducts || 0) === 0 ? '#a7f3d0' : '#fde047', fontWeight: 600 }}>
                  {(metrics?.lowStockProducts || 0) === 0 ? 'Ổn định & Tối ưu' : 'Cần nhập hàng bổ sung'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. 12-Column Grid (Flux Architecture) */}
      <Row gutter={[20, 20]}>
        {/* Left Column (7/12 cols): Revenue Growth Chart & Recent Orders List */}
        <Col xs={24} xl={14} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Revenue Growth Card */}
          <Card
            bordered={false}
            style={{
              borderRadius: 16,
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
              border: colors.cardBorder,
              backgroundColor: colors.cardBg,
            }}
            bodyStyle={{ padding: '22px 26px' }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, gap: 12 }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: colors.textMain }}>Tăng trưởng doanh thu</div>
                <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
                  Xu hướng phát sinh doanh thu định kỳ toàn sàn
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
                      backgroundColor: chartPeriod === 'Day' ? (isDark ? '#3b82f6' : '#0f172a') : 'transparent',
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
                      backgroundColor: chartPeriod === 'Month' ? (isDark ? '#3b82f6' : '#0f172a') : 'transparent',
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
                  Báo cáo
                </Button>
              </Space>
            </div>

            {isRevenueLoading ? (
              <div style={{ height: 210, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Spin tip="Đang tải dữ liệu biểu đồ..." />
              </div>
            ) : dataPoints.length === 0 ? (
              <div style={{ height: 180, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: colors.textMuted }}>
                <BarChartOutlined style={{ fontSize: 36, marginBottom: 8 }} />
                <span>Chưa có dữ liệu giao dịch trong chu kỳ này.</span>
              </div>
            ) : (
              <div>
                {/* Responsive SVG Bar Visualizer */}
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: 190, padding: '16px 0 8px 0', borderBottom: `1px solid ${colors.divider}` }}>
                  {dataPoints.map((item, idx) => {
                    const heightPercent = Math.max(Math.round((item.revenue / maxRevenue) * 100), 6);
                    return (
                      <Tooltip
                        key={idx}
                        title={
                          <div style={{ padding: '2px 4px' }}>
                            <div style={{ fontWeight: 700 }}>{item.period}</div>
                            <div>Doanh thu: {item.revenue.toLocaleString('vi-VN')} ₫</div>
                            <div>Số đơn: {item.orderCount}</div>
                          </div>
                        }
                      >
                        <div
                          style={{
                            flex: 1,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            height: '100%',
                            justifyContent: 'flex-end',
                            cursor: 'pointer',
                          }}
                        >
                          <div
                            style={{
                              width: '100%',
                              maxWidth: 36,
                              height: `${heightPercent}%`,
                              borderRadius: '6px 6px 0 0',
                              background: 'linear-gradient(180deg, #10b981 0%, #059669 100%)',
                              transition: 'all 0.3s',
                            }}
                          />
                        </div>
                      </Tooltip>
                    );
                  })}
                </div>

                {/* X-axis labels */}
                <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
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

          {/* Recent Transactions & Orders (Flux Activity List Style) */}
          <Card
            bordered={false}
            style={{
              borderRadius: 16,
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
              border: colors.cardBorder,
              backgroundColor: colors.cardBg,
            }}
            bodyStyle={{ padding: '22px 26px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: colors.textMain }}>Giao dịch & Đơn hàng mới</div>
                <div style={{ fontSize: 12, color: colors.textMuted }}>Các đơn hàng phát sinh gần nhất từ khách hàng</div>
              </div>
              <Button
                type="link"
                onClick={() => navigate('/admin/orders')}
                style={{ padding: 0, fontWeight: 600, color: '#10b981', display: 'flex', alignItems: 'center', gap: 4 }}
              >
                Xem tất cả <ArrowRightOutlined />
              </Button>
            </div>

            {isOrdersLoading ? (
              <div style={{ padding: '30px 0', textAlign: 'center' }}><Spin /></div>
            ) : (recentOrdersData?.items?.length || 0) === 0 ? (
              <div style={{ padding: '30px 0', textAlign: 'center', color: colors.textMuted }}>
                Chưa có đơn hàng nào phát sinh.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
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
                        padding: '10px 14px',
                        borderRadius: 12,
                        backgroundColor: colors.itemBg,
                        border: `1px solid ${colors.divider}`,
                        transition: 'background 0.2s',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                        <Avatar
                          style={{
                            background: 'linear-gradient(135deg, #10b981 0%, #3b82f6 100%)',
                            color: '#ffffff',
                            fontWeight: 700,
                            fontSize: 12,
                            flexShrink: 0,
                          }}
                        >
                          {initials}
                        </Avatar>
                        <div style={{ overflow: 'hidden' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontWeight: 600, color: colors.textMain, fontSize: 13 }}>
                              {order.customerName || 'Khách vãng lai'}
                            </span>
                            <span style={{ color: '#0284c7', fontSize: 12, fontWeight: 600 }}>
                              #{order.orderCode}
                            </span>
                          </div>
                          <div style={{ fontSize: 11, color: colors.textMuted, display: 'flex', alignItems: 'center', gap: 6 }}>
                            <ClockCircleOutlined style={{ fontSize: 10 }} />
                            <span>{dayjs(order.createdAt).format('HH:mm - DD/MM/YYYY')}</span>
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
                        {getOrderStatusTag(order.status)}
                        <span style={{ fontWeight: 700, color: '#10b981', fontSize: 14 }}>
                          +{order.totalAmount.toLocaleString('vi-VN')} ₫
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </Col>

        {/* Right Column (5/12 cols): Order Fulfillment + Top Products + Low Stock */}
        <Col xs={24} xl={10} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Order Fulfillment Progress (Flux Sprint/Progress Style) */}
          <Card
            bordered={false}
            style={{
              borderRadius: 16,
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
              border: colors.cardBorder,
              backgroundColor: colors.cardBg,
            }}
            bodyStyle={{ padding: '22px 24px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: colors.textMain }}>Tiến độ xử lý đơn hàng</div>
                <div style={{ fontSize: 12, color: colors.textMuted }}>Tổng {totalCalculatedOrders} đơn phát sinh</div>
              </div>
              <Button
                type="link"
                onClick={() => navigate('/admin/orders')}
                style={{ padding: 0, fontSize: 12, fontWeight: 600, color: '#10b981' }}
              >
                Chi tiết →
              </Button>
            </div>

            {/* Segmented Multi-Color Progress Bar */}
            <div
              style={{
                height: 12,
                borderRadius: 6,
                backgroundColor: isDark ? '#1f2937' : '#e2e8f0',
                display: 'flex',
                overflow: 'hidden',
                margin: '12px 0 16px 0',
              }}
            >
              <div
                style={{
                  width: `${completedPct}%`,
                  backgroundColor: '#10b981',
                  transition: 'width 0.4s',
                }}
              />
              <div
                style={{
                  width: `${processingPct}%`,
                  backgroundColor: '#3b82f6',
                  transition: 'width 0.4s',
                }}
              />
              <div
                style={{
                  width: `${pendingPct}%`,
                  backgroundColor: '#f59e0b',
                  transition: 'width 0.4s',
                }}
              />
            </div>

            {/* Progress Legends */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#10b981' }} />
                <span style={{ color: colors.textMuted }}>Hoàn thành ({completed})</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#3b82f6' }} />
                <span style={{ color: colors.textMuted }}>Đang xử lý ({processing})</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#f59e0b' }} />
                <span style={{ color: colors.textMuted }}>Chờ duyệt ({pending})</span>
              </div>
            </div>
          </Card>

          {/* Top Selling Products */}
          <Card
            bordered={false}
            style={{
              borderRadius: 16,
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
              border: colors.cardBorder,
              backgroundColor: colors.cardBg,
            }}
            bodyStyle={{ padding: '22px 24px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: colors.textMain }}>Sản phẩm bán chạy nhất</div>
                <div style={{ fontSize: 12, color: colors.textMuted }}>Top sản phẩm dẫn đầu doanh số</div>
              </div>
              <Button
                type="link"
                onClick={() => navigate('/admin/products')}
                style={{ padding: 0, fontSize: 12, fontWeight: 600, color: '#10b981' }}
              >
                Tất cả →
              </Button>
            </div>

            {isTopLoading ? (
              <div style={{ padding: '30px 0', textAlign: 'center' }}><Spin /></div>
            ) : (topProductsReport?.products?.length || 0) === 0 ? (
              <div style={{ padding: '20px 0', textAlign: 'center', color: colors.textMuted }}>
                Chưa có dữ liệu sản phẩm.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {topProductsReport?.products.map((item, index) => {
                  const rankColors = [
                    'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', // Gold
                    'linear-gradient(135deg, #94a3b8 0%, #64748b 100%)', // Silver
                    'linear-gradient(135deg, #b45309 0%, #78350f 100%)', // Bronze
                    isDark ? '#1f2937' : '#f1f5f9',
                    isDark ? '#1f2937' : '#f1f5f9',
                  ];
                  const rankTextColor = index < 3 ? '#ffffff' : (isDark ? '#94a3b8' : '#475569');

                  return (
                    <div
                      key={item.productId}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 12px',
                        borderRadius: 10,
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
                            background: rankColors[index] || (isDark ? '#1f2937' : '#f1f5f9'),
                            color: rankTextColor,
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
                          <div style={{ fontSize: 11, color: colors.textMuted }}>
                            SKU: {item.sku}
                          </div>
                        </div>
                      </div>

                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <div style={{ fontWeight: 700, color: '#10b981', fontSize: 12.5 }}>
                          {item.totalRevenue.toLocaleString('vi-VN')} ₫
                        </div>
                        <div style={{ fontSize: 10.5, color: colors.textMuted }}>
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
          {(lowStockData?.items?.length || 0) > 0 ? (
            <Card
              bordered={false}
              style={{
                borderRadius: 16,
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
                border: isDark ? '1px solid #7c2d12' : '1px solid #fed7aa',
                backgroundColor: isDark ? '#1c130d' : '#fffaf5',
              }}
              bodyStyle={{ padding: '20px 22px' }}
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
                    fontWeight: 600,
                    fontSize: 11,
                  }}
                >
                  Nhập PO
                </Button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {lowStockData?.items.slice(0, 3).map((prod) => (
                  <div
                    key={prod.productId}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 8,
                      backgroundColor: isDark ? '#29140a' : '#ffffff',
                      border: isDark ? '1px solid #431407' : '1px solid #fed7aa',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, color: colors.textMain, fontSize: 12 }}>{prod.productName}</div>
                      <div style={{ fontSize: 10.5, color: colors.textMuted }}>SKU: {prod.sku}</div>
                    </div>
                    <Tag color="error" style={{ margin: 0, fontWeight: 700, fontSize: 11 }}>
                      Còn {prod.quantity} / Tối thiểu {prod.minimumStock}
                    </Tag>
                  </div>
                ))}
              </div>
            </Card>
          ) : (
            <Card
              bordered={false}
              style={{
                borderRadius: 16,
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
                border: isDark ? '1px solid #064e3b' : '1px solid #bbf7d0',
                backgroundColor: isDark ? '#06261b' : '#f0fdf4',
              }}
              bodyStyle={{ padding: '18px 22px' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <CheckCircleOutlined style={{ fontSize: 20, color: '#10b981' }} />
                <div>
                  <div style={{ fontWeight: 700, color: isDark ? '#6ee7b7' : '#166534', fontSize: 13.5 }}>
                    Tồn kho an toàn
                  </div>
                  <div style={{ fontSize: 11.5, color: isDark ? '#a7f3d0' : '#15803d' }}>
                    Không có sản phẩm nào chạm ngưỡng tồn kho tối thiểu.
                  </div>
                </div>
              </div>
            </Card>
          )}
        </Col>
      </Row>
    </div>
  );
};

export default AdminDashboard;
