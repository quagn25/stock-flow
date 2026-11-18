import React from 'react';
import { Card, Tooltip, Spin } from 'antd';
import type { MonthlyXntComboDto } from '../../reports/types';

interface MonthlyXntComboChartProps {
  data?: MonthlyXntComboDto;
  isLoading: boolean;
  isDark: boolean;
}

export const MonthlyXntComboChart: React.FC<MonthlyXntComboChartProps> = ({
  data,
  isLoading,
  isDark,
}) => {
  const cardBg = isDark ? '#111827' : '#ffffff';
  const cardBorder = isDark ? '1px solid #1f2937' : '1px solid #e2e8f0';
  const textMain = isDark ? '#f8fafc' : '#0f172a';
  const textMuted = isDark ? '#94a3b8' : '#64748b';

  const dataPoints = data?.dataPoints || [];
  const maxVal = Math.max(
    ...dataPoints.map((d) => Math.max(d.inflowValue, d.outflowValue, d.grossProfit)),
    10000000
  );

  const formatShort = (val: number) => {
    if (val >= 1_000_000_000) return (val / 1_000_000_000).toFixed(1) + ' Tỷ';
    if (val >= 1_000_000) return (val / 1_000_000).toFixed(1) + ' Tr';
    return (val / 1000).toFixed(0) + 'k';
  };

  return (
    <Card
      bordered={false}
      style={{
        borderRadius: 14,
        backgroundColor: cardBg,
        border: cardBorder,
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
      }}
      bodyStyle={{ padding: '22px 24px' }}
    >
      {/* 1. Header with Legends and 3 Summaries */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, marginBottom: 16 }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, color: textMain }}>
            Nhập, xuất và lãi gộp 12 tháng gần nhất
          </div>
          <div style={{ fontSize: 12, color: textMuted, marginTop: 2 }}>
            So sánh giá trị hàng nhập, doanh thu xuất bán và lợi nhuận ròng
          </div>
        </div>

        {/* Legend */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: '#059669' }} />
            <span style={{ color: textMuted }}>Nhập kho</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: '#ea580c' }} />
            <span style={{ color: textMuted }}>Xuất kho</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 14, height: 3, borderRadius: 1.5, backgroundColor: '#f59e0b' }} />
            <span style={{ color: textMuted }}>Lãi gộp</span>
          </div>
        </div>
      </div>

      {/* 3 Metric Pills */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 12,
          padding: '10px 14px',
          backgroundColor: isDark ? '#1f2937' : '#f8fafc',
          borderRadius: 8,
          marginBottom: 20,
        }}
      >
        <div>
          <div style={{ fontSize: 11, color: textMuted }}>Tổng nhập 12T</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: '#059669', fontVariantNumeric: 'tabular-nums' }}>
            {(data?.totalInflow12Months ?? 0).toLocaleString('vi-VN')} ₫
          </div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: textMuted }}>Tổng xuất 12T</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: '#ea580c', fontVariantNumeric: 'tabular-nums' }}>
            {(data?.totalOutflow12Months ?? 0).toLocaleString('vi-VN')} ₫
          </div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: textMuted }}>Lãi gộp 12T</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: '#f59e0b', fontVariantNumeric: 'tabular-nums' }}>
            {(data?.totalGrossProfit12Months ?? 0).toLocaleString('vi-VN')} ₫
          </div>
        </div>
      </div>

      {isLoading ? (
        <div style={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Spin tip="Đang tải dữ liệu biểu đồ XNT..." />
        </div>
      ) : dataPoints.length === 0 ? (
        <div style={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', color: textMuted, fontSize: 13 }}>
          Chưa có dữ liệu biến động 12 tháng.
        </div>
      ) : (
        <div>
          {/* Chart Frame */}
          <div style={{ position: 'relative', height: 200, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            {/* Guidelines */}
            <div style={{ display: 'flex', alignItems: 'center', width: '100%', gap: 8 }}>
              <span style={{ fontSize: 11, color: textMuted, width: 55, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                {formatShort(maxVal)}
              </span>
              <div style={{ flex: 1, borderTop: `1px dashed ${isDark ? '#374151' : '#e2e8f0'}` }} />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', width: '100%', gap: 8 }}>
              <span style={{ fontSize: 11, color: textMuted, width: 55, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                {formatShort(maxVal * 0.5)}
              </span>
              <div style={{ flex: 1, borderTop: `1px dashed ${isDark ? '#374151' : '#e2e8f0'}` }} />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', width: '100%', gap: 8 }}>
              <span style={{ fontSize: 11, color: textMuted, width: 55, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                0 ₫
              </span>
              <div style={{ flex: 1, borderTop: `1px solid ${isDark ? '#4b5563' : '#cbd5e1'}` }} />
            </div>

            {/* Bars and Line Chart Overlay */}
            <div
              style={{
                position: 'absolute',
                left: 63,
                right: 0,
                top: 8,
                bottom: 0,
                display: 'flex',
                alignItems: 'flex-end',
                gap: 8,
              }}
            >
              {dataPoints.map((item, idx) => {
                const inHeight = Math.max(Math.round((item.inflowValue / maxVal) * 100), 3);
                const outHeight = Math.max(Math.round((item.outflowValue / maxVal) * 100), 3);
                const profitHeight = Math.max(Math.round((item.grossProfit / maxVal) * 100), 3);

                return (
                  <Tooltip
                    key={idx}
                    title={
                      <div style={{ padding: '2px 4px', fontSize: 12 }}>
                        <div style={{ fontWeight: 700, marginBottom: 4 }}>Tháng {item.month}</div>
                        <div style={{ color: '#34d399' }}>Nhập kho: {item.inflowValue.toLocaleString()} ₫</div>
                        <div style={{ color: '#fb923c' }}>Xuất kho: {item.outflowValue.toLocaleString()} ₫</div>
                        <div style={{ color: '#fbbf24' }}>Lãi gộp: {item.grossProfit.toLocaleString()} ₫</div>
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
                        position: 'relative',
                        cursor: 'pointer',
                        padding: '0 2px',
                      }}
                    >
                      {/* Bars Group */}
                      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, width: '100%', height: '100%' }}>
                        {/* Inflow Bar (Green) */}
                        <div
                          style={{
                            flex: 1,
                            height: `${inHeight}%`,
                            borderRadius: '3px 3px 0 0',
                            backgroundColor: '#059669',
                            opacity: 0.85,
                            transition: 'height 0.3s ease',
                          }}
                        />
                        {/* Outflow Bar (Orange) */}
                        <div
                          style={{
                            flex: 1,
                            height: `${outHeight}%`,
                            borderRadius: '3px 3px 0 0',
                            backgroundColor: '#ea580c',
                            opacity: 0.85,
                            transition: 'height 0.3s ease',
                          }}
                        />
                      </div>

                      {/* Profit Dot Indicator */}
                      <div
                        style={{
                          position: 'absolute',
                          bottom: `calc(${profitHeight}% - 4px)`,
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          backgroundColor: '#f59e0b',
                          border: '2px solid #ffffff',
                          boxShadow: '0 0 4px rgba(0,0,0,0.2)',
                          zIndex: 2,
                        }}
                      />
                    </div>
                  </Tooltip>
                );
              })}
            </div>
          </div>

          {/* X-axis labels */}
          <div style={{ display: 'flex', marginLeft: 63, gap: 8, marginTop: 8 }}>
            {dataPoints.map((item, idx) => (
              <div
                key={idx}
                style={{
                  flex: 1,
                  textAlign: 'center',
                  fontSize: 10,
                  color: textMuted,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {item.month}
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
};
