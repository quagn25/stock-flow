import React, { useState, useMemo } from 'react';
import { Row, Col, Card, Spin, Button, Tag, Segmented } from 'antd';
import {
  CheckCircleOutlined,
  SyncOutlined,
  PlusOutlined,
  AlertOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';

import { useGetMetricsQuery } from '../dashboardApi';
import {
  useGetTopProductsQuery,
  useGetMonthlyXntComboQuery,
  useGetCategoryDistributionQuery,
  useGetRecentTransactionsQuery,
} from '../../reports/reportApi';
import { useGetLowStockAlertsQuery, useGetExpiringBatchesQuery } from '../../inventory/inventoryApi';
import { useGetProductsQuery } from '../../products/productApi';
import { useAppSelector } from '../../../store/hooks';
import { useTheme } from '../../../context/ThemeContext';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';

import { XntKpiCards } from '../components/XntKpiCards';
import { MonthlyXntComboChart } from '../components/MonthlyXntComboChart';
import { CategoryStockDonutChart } from '../components/CategoryStockDonutChart';
import { RecentTransactionsFeed } from '../components/RecentTransactionsFeed';
import { ImportProductModal } from '../../products/components/ImportProductModal';

export const AdminDashboard: React.FC = () => {
  useDocumentTitle('Trung Tâm Quản Trị Kho XNT');
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);
  const { isDark } = useTheme();

  const [selectedPeriod, setSelectedPeriod] = useState<string>('month');
  const [isImportModalVisible, setIsImportModalVisible] = useState(false);

  // Queries
  const { data: metrics, isLoading: isMetricsLoading, refetch: refetchMetrics } = useGetMetricsQuery(selectedPeriod);
  const { data: monthlyXntData, isLoading: isXntLoading } = useGetMonthlyXntComboQuery();
  const { data: categoryDistData, isLoading: isCatLoading } = useGetCategoryDistributionQuery();
  const { data: recentTransactions, isLoading: isTxLoading } = useGetRecentTransactionsQuery(6);
  const { data: topProductsReport, isLoading: isTopLoading } = useGetTopProductsQuery({ top: 5 });
  const { data: lowStockData, isLoading: isLowStockLoading } = useGetLowStockAlertsQuery({ pageSize: 5 });
  const { data: expiringBatches = [], isLoading: isExpiringLoading } = useGetExpiringBatchesQuery(30);
  const { data: allProducts = [] } = useGetProductsQuery({});

  const productNameById = useMemo(() => {
    const map = new Map<number, string>();
    allProducts.forEach((p) => map.set(p.id, p.name));
    return map;
  }, [allProducts]);

  // Order fulfillment calculation
  const completed = metrics?.completedOrders || 0;
  const processing = metrics?.processingOrders || 0;
  const pending = metrics?.pendingOrders || 0;
  const totalCalculatedOrders = completed + processing + pending;
  const totalOrderSlots = Math.max(totalCalculatedOrders, 1);
  const completedPct = Math.round((completed / totalOrderSlots) * 100);
  const processingPct = Math.round((processing / totalOrderSlots) * 100);
  const pendingPct = Math.max(0, 100 - completedPct - processingPct);

  // Period label
  const periodLabel = useMemo(() => {
    const now = dayjs();
    switch (selectedPeriod) {
      case 'quarter': {
        const q = Math.floor(now.month() / 3) + 1;
        return `Quý ${q}/${now.year()} (01/${(q - 1) * 3 + 1} - 30/${q * 3})`;
      }
      case 'year':
        return `Năm ${now.year()} (01/01 - 31/12)`;
      case 'all':
        return 'Toàn bộ thời gian';
      case 'month':
      default:
        return `Tháng ${now.format('MM/YYYY')} (01/${now.format('MM')} - ${now.endOf('month').format('DD/MM')})`;
    }
  }, [selectedPeriod]);

  // Colors
  const colors = {
    cardBg: isDark ? '#111827' : '#ffffff',
    cardBorder: isDark ? '1px solid #1f2937' : '1px solid #e2e8f0',
    headerBg: isDark ? '#1a2234' : '#f8fafc',
    textMain: isDark ? '#f8fafc' : '#0f172a',
    textMuted: isDark ? '#94a3b8' : '#64748b',
    itemBg: isDark ? '#1f2937' : '#f8fafc',
    divider: isDark ? '#374151' : '#f1f5f9',
  };

  const handleCreateBatchLowStockPO = () => {
    navigate('/admin/purchase-orders', {
      state: { prefillLowStock: true },
    });
  };

  return (
    <div className="sf-page-enter" style={{ display: 'flex', flexDirection: 'column', gap: 24, paddingBottom: 32 }}>
      {/* 1. Header Action Bar (no redundant hero banner) */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h1 style={{ fontSize: 22, fontWeight: 700, color: colors.textMain, margin: 0, letterSpacing: '-0.02em' }}>
              Tổng quan Kho & Kinh doanh
            </h1>
          </div>
          <p style={{ margin: '4px 0 0 0', color: colors.textMuted, fontSize: 13 }}>
            {user?.fullName || 'Quản trị viên'} · Kỳ báo cáo: <strong style={{ color: colors.textMain }}>{periodLabel}</strong>
          </p>
        </div>

        {/* Period Selector & Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <Segmented
            value={selectedPeriod}
            onChange={(val) => setSelectedPeriod(val as string)}
            options={[
              { label: 'Tháng này', value: 'month' },
              { label: 'Quý này', value: 'quarter' },
              { label: 'Năm nay', value: 'year' },
              { label: 'Tất cả', value: 'all' },
            ]}
            style={{
              backgroundColor: isDark ? '#1f2937' : '#f1f5f9',
              fontWeight: 600,
              padding: 3,
            }}
          />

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
            icon={<UploadOutlined />}
            onClick={() => setIsImportModalVisible(true)}
            style={{
              height: 38,
              borderRadius: 8,
              borderColor: isDark ? '#374151' : '#e2e8f0',
              backgroundColor: colors.cardBg,
              color: colors.textMain,
              fontWeight: 500,
            }}
          >
            Nhập Excel
          </Button>

          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => navigate('/admin/purchase-orders')}
            style={{
              height: 38,
              borderRadius: 8,
              backgroundColor: '#15803d',
              borderColor: '#15803d',
              fontWeight: 600,
            }}
          >
            Nhập hàng PO
          </Button>
        </div>
      </div>

      {/* 2. 5 Flat Typographic KPIs (no gradients, no pastel icon boxes, no fake fallbacks) */}
      <XntKpiCards
        metrics={metrics}
        isLoading={isMetricsLoading}
        isDark={isDark}
        periodLabel={periodLabel}
      />

      {/* 4. Row 2 Cột: Biểu đồ Combo 12 Tháng & Donut Phân Bổ Nhóm Hàng */}
      <Row gutter={[20, 20]}>
        <Col xs={24} xl={14}>
          <MonthlyXntComboChart
            data={monthlyXntData}
            isLoading={isXntLoading}
            isDark={isDark}
          />
        </Col>
        <Col xs={24} xl={10}>
          <CategoryStockDonutChart
            data={categoryDistData}
            isLoading={isCatLoading}
            isDark={isDark}
          />
        </Col>
      </Row>

      {/* 5. Row 2 Cột: Tác Nghiệp Kho (Recent Transactions & Top Products & Low Stock Alert) */}
      <Row gutter={[20, 20]}>
        {/* Left Column: Feed Phiếu Gần Nhất & Top Sản Phẩm */}
        <Col xs={24} xl={14} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Feed Phiếu Gần Đây */}
          <RecentTransactionsFeed
            transactions={recentTransactions}
            isLoading={isTxLoading}
            isDark={isDark}
          />

          {/* Top Selling Products (clean tabular ranks, single brand hue bar) */}
          <Card
            variant="borderless"
            style={{
              borderRadius: 10,
              boxShadow: 'none',
              border: colors.cardBorder,
              backgroundColor: colors.cardBg,
            }}
            styles={{ body: { padding: '20px 22px' } }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: colors.textMain }}>Top 5 sản phẩm xuất nhiều nhất</div>
                <div style={{ fontSize: 12, color: colors.textMuted }}>Xếp theo doanh thu xuất bán thực tế</div>
              </div>
              <Button
                type="link"
                onClick={() => navigate('/admin/products')}
                style={{
                  height: 36,
                  padding: '4px 8px',
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#0d9468',
                }}
              >
                Tất cả →
              </Button>
            </div>

            {isTopLoading ? (
              <div style={{ padding: '30px 0', textAlign: 'center' }}><Spin /></div>
            ) : (topProductsReport?.products?.length || 0) === 0 ? (
              <div style={{ padding: '24px 0', textAlign: 'center', color: colors.textMuted, fontSize: 13 }}>
                Chưa có dữ liệu sản phẩm xuất bán trong kỳ.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {topProductsReport?.products.map((item, index) => {
                  const maxRevenue = topProductsReport.products[0]?.totalRevenue || 1;
                  const ratio = Math.min(100, Math.round((item.totalRevenue / maxRevenue) * 100));

                  return (
                    <div
                      key={item.productId}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px 12px',
                        borderRadius: 8,
                        backgroundColor: colors.itemBg,
                        border: `1px solid ${colors.divider}`,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1, paddingRight: 16 }}>
                        <span
                          style={{
                            width: 22,
                            fontWeight: 600,
                            fontSize: 13,
                            color: colors.textMuted,
                            fontVariantNumeric: 'tabular-nums',
                            flexShrink: 0,
                          }}
                        >
                          {index + 1}.
                        </span>

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                            <span style={{ fontWeight: 600, color: colors.textMain, fontSize: 13.5, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                              {item.productName}
                            </span>
                            <span style={{ fontSize: 12, color: colors.textMuted, flexShrink: 0, marginLeft: 8, fontVariantNumeric: 'tabular-nums' }}>
                              {item.totalQuantitySold.toLocaleString('vi-VN')} đv
                            </span>
                          </div>

                          <div style={{ height: 4, borderRadius: 2, backgroundColor: isDark ? '#374151' : '#e2e8f0', overflow: 'hidden' }}>
                            <div
                              style={{
                                width: `${ratio}%`,
                                height: '100%',
                                backgroundColor: '#0d9468',
                                borderRadius: 2,
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <div style={{ fontWeight: 700, color: colors.textMain, fontSize: 13.5, fontVariantNumeric: 'tabular-nums' }}>
                          {item.totalRevenue.toLocaleString('vi-VN')} ₫
                        </div>
                        <div style={{ fontSize: 11, color: colors.textMuted, marginTop: 1 }}>
                          {item.sku}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </Col>

        {/* Right Column: Lô sắp hết hạn FEFO, Cảnh Báo Tồn Kho & Tiến Độ Đơn */}
        <Col xs={24} xl={10} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Cảnh báo lô hàng sắp hết hạn (FEFO) */}
          <Card
            variant="borderless"
            style={{
              borderRadius: 10,
              boxShadow: 'none',
              border: expiringBatches.some((b) => (b.daysUntilExpiry ?? 99) <= 7)
                ? (isDark ? '1px solid #7f1d1d' : '1px solid #fecaca')
                : colors.cardBorder,
              backgroundColor: colors.cardBg,
            }}
            styles={{ body: { padding: '20px 22px' } }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 15, fontWeight: 700, color: colors.textMain }}>
                    Lô sắp hết hạn (FEFO)
                  </span>
                  {expiringBatches.length > 0 && (
                    <Tag color="warning" style={{ borderRadius: 6, padding: '0 7px', fontWeight: 600, fontSize: 11, margin: 0 }}>
                      {expiringBatches.length} lô
                    </Tag>
                  )}
                </div>
                <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
                  Hạn sử dụng còn ≤ 30 ngày cần ưu tiên xuất trước
                </div>
              </div>
              <Button
                type="link"
                onClick={() => navigate('/admin/inventory')}
                style={{ height: 34, padding: '4px 8px', fontSize: 13, fontWeight: 600, color: '#0d9468' }}
              >
                Xem kho →
              </Button>
            </div>

            {isExpiringLoading ? (
              <div style={{ padding: '24px 0', textAlign: 'center' }}><Spin /></div>
            ) : expiringBatches.length === 0 ? (
              <div style={{ padding: '18px 0', textAlign: 'center', color: colors.textMuted, fontSize: 13 }}>
                Không có lô hàng nào sắp hết hạn trong 30 ngày tới.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {expiringBatches.slice(0, 5).map((batch) => {
                  const days = batch.daysUntilExpiry ?? 0;
                  const isUrgent = days <= 7;
                  return (
                    <div
                      key={batch.id}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 8,
                        backgroundColor: colors.itemBg,
                        border: `1px solid ${colors.divider}`,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: 13, color: colors.textMain, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {productNameById.get(batch.productId) || `SP #${batch.productId}`}
                        </div>
                        <div style={{ fontSize: 11.5, color: colors.textMuted, marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>
                          {batch.batchNumber} · Còn {batch.quantity} đv
                        </div>
                      </div>
                      <Tag
                        color={days < 0 || isUrgent ? 'error' : 'warning'}
                        style={{ margin: 0, fontWeight: 600, fontSize: 11.5, fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}
                      >
                        {days < 0 ? `Quá hạn ${Math.abs(days)}d` : days === 0 ? 'Hết hạn hôm nay' : `Còn ${days} ngày`}
                      </Tag>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Cảnh Báo Tồn Kho Dưới Định Mức với nút gom đơn */}
          <Card
            variant="borderless"
            style={{
              borderRadius: 10,
              boxShadow: 'none',
              border: (lowStockData?.items?.length || 0) > 0 
                ? (isDark ? '1px solid #7c2d12' : '1px solid #fed7aa')
                : colors.cardBorder,
              backgroundColor: colors.cardBg,
            }}
            styles={{ body: { padding: '20px 22px' } }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 16, fontWeight: 700, color: colors.textMain }}>
                    Cảnh báo tồn kho
                  </span>
                  {(lowStockData?.items?.length || 0) > 0 && (
                    <Tag color="error" style={{ borderRadius: 10, padding: '1px 8px', fontWeight: 700, fontSize: 11 }}>
                      {lowStockData?.totalCount || lowStockData?.items.length} mặt hàng
                    </Tag>
                  )}
                </div>
                <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
                  Sản phẩm đã chạm hoặc giảm dưới định mức an toàn
                </div>
              </div>

              <Button
                type="link"
                onClick={() => navigate('/admin/inventory')}
                style={{
                  height: 36,
                  padding: '4px 8px',
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#15803d',
                }}
              >
                Xem kho →
              </Button>
            </div>

            {isLowStockLoading ? (
              <div style={{ padding: '30px 0', textAlign: 'center' }}><Spin /></div>
            ) : (lowStockData?.items?.length || 0) === 0 ? (
              <div style={{ padding: '24px 0', textAlign: 'center', color: '#15803d', fontSize: 13, fontWeight: 500 }}>
                <CheckCircleOutlined style={{ fontSize: 24, marginBottom: 8, display: 'block' }} />
                Tất cả mặt hàng đều đạt mức tồn an toàn
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {lowStockData?.items.slice(0, 5).map((item) => {
                  const isZero = item.quantity <= 0;
                  const ratio = item.minimumStock > 0 ? Math.min(100, Math.round((item.quantity / item.minimumStock) * 100)) : 0;
                  const statusColor = isZero ? '#ef4444' : '#f59e0b';

                  return (
                    <div
                      key={item.productId}
                      style={{
                        padding: '12px 14px',
                        borderRadius: 10,
                        backgroundColor: colors.itemBg,
                        border: `1px solid ${colors.divider}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                          <span style={{ fontWeight: 600, color: colors.textMain, fontSize: 13, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                            {item.productName}
                          </span>
                          <span style={{ fontSize: 12, color: statusColor, fontWeight: 700 }}>
                            {item.quantity} / tối thiểu {item.minimumStock}
                          </span>
                        </div>

                        {/* Progress Bar */}
                        <div style={{ height: 5, borderRadius: 3, backgroundColor: isDark ? '#374151' : '#e2e8f0', overflow: 'hidden' }}>
                          <div
                            style={{
                              width: `${Math.max(5, ratio)}%`,
                              height: '100%',
                              backgroundColor: statusColor,
                              borderRadius: 3,
                            }}
                          />
                        </div>
                      </div>

                      <Button
                        size="small"
                        type="primary"
                        onClick={() => navigate('/admin/purchase-orders')}
                        style={{
                          borderRadius: 6,
                          fontSize: 12,
                          backgroundColor: '#15803d',
                          borderColor: '#15803d',
                          fontWeight: 600,
                          flexShrink: 0,
                        }}
                      >
                        Nhập thêm
                      </Button>
                    </div>
                  );
                })}

                {/* Batch Order Quick Action Button */}
                <Button
                  block
                  icon={<AlertOutlined />}
                  onClick={handleCreateBatchLowStockPO}
                  style={{
                    height: 40,
                    borderRadius: 8,
                    fontWeight: 600,
                    backgroundColor: isDark ? '#374151' : '#f8fafc',
                    borderColor: isDark ? '#4b5563' : '#cbd5e1',
                    color: colors.textMain,
                    marginTop: 6,
                  }}
                >
                  Lập 1 phiếu nhập cho tất cả hàng sắp hết
                </Button>
              </div>
            )}
          </Card>

          {/* Order Fulfillment Progress */}
          <Card
            variant="borderless"
            style={{
              borderRadius: 14,
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
              border: colors.cardBorder,
              backgroundColor: colors.cardBg,
            }}
            styles={{ body: { padding: '22px 24px' } }}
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
                  color: '#15803d',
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
              <div style={{ width: `${completedPct}%`, backgroundColor: '#15803d', transition: 'width 0.4s' }} />
              <div style={{ width: `${processingPct}%`, backgroundColor: '#2563eb', transition: 'width 0.4s' }} />
              <div style={{ width: `${pendingPct}%`, backgroundColor: '#d97706', transition: 'width 0.4s' }} />
            </div>

            {/* Progress Legends */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#15803d' }} />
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
        </Col>
      </Row>

      <ImportProductModal
        visible={isImportModalVisible}
        onClose={() => setIsImportModalVisible(false)}
        onSuccess={() => refetchMetrics()}
      />
    </div>
  );
};

export default AdminDashboard;
