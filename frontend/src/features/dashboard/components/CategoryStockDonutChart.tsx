import React from 'react';
import { Card, Spin } from 'antd';
import type { CategoryDistributionDto } from '../../reports/types';

interface CategoryStockDonutChartProps {
  data?: CategoryDistributionDto;
  isLoading: boolean;
  isDark: boolean;
}

const CATEGORY_COLORS = [
  '#0284c7', // Sky Blue
  '#059669', // Emerald
  '#ea580c', // Orange
  '#f59e0b', // Amber
  '#8b5cf6', // Purple
  '#ec4899', // Pink
  '#14b8a6', // Teal
  '#64748b', // Slate
];

export const CategoryStockDonutChart: React.FC<CategoryStockDonutChartProps> = ({
  data,
  isLoading,
  isDark,
}) => {
  const cardBg = isDark ? '#111827' : '#ffffff';
  const cardBorder = isDark ? '1px solid #1f2937' : '1px solid #e2e8f0';
  const textMain = isDark ? '#f8fafc' : '#0f172a';
  const textMuted = isDark ? '#94a3b8' : '#64748b';

  const items = data?.items || [];
  const grandTotal = data?.grandTotalValue || 0;

  // Donut SVG circumference (r = 50, circ = 2 * PI * 50 = 314.16)
  const radius = 50;
  const circumference = 2 * Math.PI * radius;

  return (
    <Card
      bordered={false}
      style={{
        borderRadius: 14,
        backgroundColor: cardBg,
        border: cardBorder,
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
      }}
      bodyStyle={{ padding: '22px 24px', flex: 1, display: 'flex', flexDirection: 'column' }}
    >
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 16, fontWeight: 700, color: textMain }}>
          Cơ cấu tồn kho theo nhóm hàng
        </div>
        <div style={{ fontSize: 12, color: textMuted, marginTop: 2 }}>
          Tỷ trọng giá trị vốn lưu động phân bổ theo từng danh mục
        </div>
      </div>

      {isLoading ? (
        <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Spin tip="Đang tải cơ cấu tồn kho..." />
        </div>
      ) : items.length === 0 ? (
        <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center', color: textMuted, fontSize: 13 }}>
          Chưa có dữ liệu tồn kho theo nhóm hàng.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, flex: 1, justifyContent: 'center' }}>
          {/* Donut Visual & Center Metric */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 24 }}>
            <div style={{ position: 'relative', width: 140, height: 140, flexShrink: 0 }}>
              <svg viewBox="0 0 140 140" style={{ width: '100%', height: '100%' }}>
                {/* Background Ring */}
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={isDark ? '#1f2937' : '#f1f5f9'}
                  strokeWidth="16"
                />

                {/* Donut Segments */}
                {items.slice(0, 8).reduce<{ elements: React.ReactNode[]; offset: number }>(
                  (acc, cat, idx) => {
                    const strokeDasharray = `${(circumference * cat.percentage) / 100} ${circumference}`;
                    const strokeDashoffset = -((circumference * acc.offset) / 100);
                    const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
                    acc.elements.push(
                      <circle
                        key={cat.categoryId}
                        cx="70"
                        cy="70"
                        r={radius}
                        fill="none"
                        stroke={color}
                        strokeWidth="16"
                        strokeDasharray={strokeDasharray}
                        strokeDashoffset={strokeDashoffset}
                        transform="rotate(-90 70 70)"
                        style={{ transition: 'all 0.4s' }}
                      />
                    );
                    acc.offset += cat.percentage;
                    return acc;
                  },
                  { elements: [], offset: 0 }
                ).elements}

                {/* Center Text */}
                <text x="70" y="66" textAnchor="middle" style={{ fontSize: 13, fontWeight: 700, fill: textMain }}>
                  {items.length} nhóm
                </text>
                <text x="70" y="80" textAnchor="middle" style={{ fontSize: 10, fill: textMuted }}>
                  danh mục
                </text>
              </svg>
            </div>

            {/* Total Value Summary Box */}
            <div
              style={{
                padding: '12px 16px',
                borderRadius: 10,
                backgroundColor: isDark ? '#1f2937' : '#f8fafc',
                border: `1px solid ${isDark ? '#374151' : '#e2e8f0'}`,
              }}
            >
              <div style={{ fontSize: 11, color: textMuted }}>Tổng vốn tồn kho</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: '#059669', marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>
                {grandTotal.toLocaleString('vi-VN')} ₫
              </div>
              <div style={{ fontSize: 11, color: textMuted, marginTop: 4 }}>
                Tổng {data?.grandTotalQuantity.toLocaleString()} đơn vị lưu kho
              </div>
            </div>
          </div>

          {/* List of Categories with percentage bars */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {items.slice(0, 5).map((cat, idx) => {
              const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];

              return (
                <div key={cat.categoryId}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: color }} />
                      <span style={{ fontWeight: 600, color: textMain }}>{cat.categoryName}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ color: textMuted }}>{cat.totalValue.toLocaleString('vi-VN')} ₫</span>
                      <strong style={{ color: textMain, fontVariantNumeric: 'tabular-nums' }}>{cat.percentage}%</strong>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div
                    style={{
                      height: 5,
                      borderRadius: 3,
                      backgroundColor: isDark ? '#1f2937' : '#f1f5f9',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.min(100, Math.max(3, cat.percentage))}%`,
                        height: '100%',
                        backgroundColor: color,
                        borderRadius: 3,
                        transition: 'width 0.4s',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Card>
  );
};
