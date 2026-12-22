import React from 'react';
import { Tooltip } from 'antd';
import { InfoCircleOutlined } from '@ant-design/icons';
import type { DashboardMetricsDto } from '../dashboardApi';

interface XntKpiCardsProps {
  metrics?: DashboardMetricsDto;
  isLoading: boolean;
  isDark: boolean;
  periodLabel: string;
}

interface KpiItem {
  key: string;
  label: string;
  tooltip: string;
  value: string;
  unit?: string;
  meta: string;
  accent?: string;
}

export const XntKpiCards: React.FC<XntKpiCardsProps> = ({
  metrics,
  isLoading,
  isDark,
  periodLabel,
}) => {
  const cardBg = isDark ? '#111827' : '#ffffff';
  const cardBorder = isDark ? '1px solid #1f2937' : '1px solid #e2e8f0';
  const textMain = isDark ? '#f8fafc' : '#0f172a';
  const textMuted = isDark ? '#94a3b8' : '#64748b';
  const placeholder = isLoading ? '…' : '—';

  const currentInv = metrics?.currentInventoryValue;
  const totalProducts = metrics?.totalProducts;
  const totalStockQty = metrics?.totalStockQuantity;
  const safeProducts = metrics?.safeStockProducts;
  const safeRatio = metrics?.safeStockRatio;
  const outOfStock = metrics?.outOfStockProducts ?? 0;

  const inV = metrics?.periodInflowValue;
  const inQ = metrics?.periodInflowQuantity ?? 0;
  const inCount = metrics?.periodInflowCount ?? 0;

  const outV = metrics?.periodOutflowValue;
  const outQ = metrics?.periodOutflowQuantity ?? 0;
  const outCount = metrics?.periodOutflowCount ?? 0;

  const profit = metrics?.periodGrossProfit;
  const margin = metrics?.periodProfitMargin;

  const formatMoney = (v?: number) => (v !== undefined ? v.toLocaleString('vi-VN') : placeholder);

  const items: KpiItem[] = [
    {
      key: 'inventory-value',
      label: 'Giá trị tồn kho hiện tại',
      tooltip: 'Tổng giá trị hàng đang nằm trong kho tính theo giá vốn bình quân.',
      value: formatMoney(currentInv),
      unit: currentInv !== undefined ? '₫' : undefined,
      meta:
        totalProducts !== undefined && totalStockQty !== undefined
          ? `${totalProducts.toLocaleString('vi-VN')} SKU · ${totalStockQty.toLocaleString('vi-VN')} đơn vị`
          : 'Chưa có số liệu tồn',
    },
    {
      key: 'inflow',
      label: 'Giá trị nhập kho',
      tooltip: `Tổng giá trị phiếu nhập PO đã nhận trong ${periodLabel.toLowerCase()}.`,
      value: formatMoney(inV),
      unit: inV !== undefined ? '₫' : undefined,
      meta: `${inQ.toLocaleString('vi-VN')} đơn vị · ${inCount} phiếu PO`,
    },
    {
      key: 'outflow',
      label: 'Doanh thu xuất bán',
      tooltip: `Tổng doanh thu các đơn hàng hoàn tất trong ${periodLabel.toLowerCase()}.`,
      value: formatMoney(outV),
      unit: outV !== undefined ? '₫' : undefined,
      meta: `${outQ.toLocaleString('vi-VN')} đơn vị · ${outCount} đơn hoàn tất`,
      accent: isDark ? '#4ade80' : '#15803d',
    },
    {
      key: 'profit',
      label: 'Lãi gộp trong kỳ',
      tooltip: `Doanh thu xuất bán trừ giá vốn thực tế (snapshot UnitCost) trong ${periodLabel.toLowerCase()}.`,
      value: formatMoney(profit),
      unit: profit !== undefined ? '₫' : undefined,
      meta:
        margin !== undefined && outV !== undefined && outV > 0
          ? `Biên lãi gộp ${margin.toFixed(1)}%`
          : 'Chưa phát sinh doanh thu',
      accent: profit !== undefined && profit < 0 ? '#dc2626' : '#15803d',
    },
    {
      key: 'safety',
      label: 'Tỷ lệ tồn an toàn',
      tooltip: 'Tỷ lệ sản phẩm đang có số lượng tồn lớn hơn mức tối thiểu.',
      value: safeRatio !== undefined && totalProducts !== undefined && totalProducts > 0 ? `${safeRatio.toFixed(1)}%` : placeholder,
      meta:
        safeProducts !== undefined && totalProducts !== undefined
          ? `${safeProducts}/${totalProducts} đạt chuẩn · ${outOfStock} hết hàng`
          : 'Chưa có dữ liệu định mức',
      accent: outOfStock > 0 ? '#dc2626' : undefined,
    },
  ];

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
        gap: 12,
      }}
    >
      {items.map((item, idx) => (
        <div
          key={item.key}
          className={`sf-kpi-card sf-fade-up sf-stagger-${Math.min(idx + 1, 6)}`}
          style={{
            backgroundColor: cardBg,
            border: cardBorder,
            borderRadius: 12,
            padding: '16px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <span style={{ fontSize: 12.5, fontWeight: 500, color: textMuted }}>
              {item.label}
            </span>
            <Tooltip title={item.tooltip}>
              <InfoCircleOutlined style={{ fontSize: 12, color: textMuted, cursor: 'help' }} />
            </Tooltip>
          </div>

          <div
            style={{
              fontSize: 22,
              fontWeight: 700,
              color: textMain,
              letterSpacing: '-0.02em',
              fontVariantNumeric: 'tabular-nums',
              lineHeight: 1.25,
            }}
          >
            {item.value}
            {item.unit && (
              <span style={{ fontSize: 13.5, fontWeight: 500, color: textMuted, marginLeft: 4 }}>
                {item.unit}
              </span>
            )}
          </div>

          <div
            style={{
              fontSize: 12,
              color: item.accent ?? textMuted,
              fontWeight: item.accent ? 600 : 400,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {item.meta}
          </div>
        </div>
      ))}
    </div>
  );
};
