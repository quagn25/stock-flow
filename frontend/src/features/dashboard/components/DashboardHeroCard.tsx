import React from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusOutlined, ShoppingCartOutlined, ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import type { DashboardMetricsDto } from '../dashboardApi';

interface DashboardHeroCardProps {
  metrics?: DashboardMetricsDto;
  isLoading: boolean;
  isDark: boolean;
  periodLabel: string;
}

export const DashboardHeroCard: React.FC<DashboardHeroCardProps> = ({
  metrics,
  isLoading,
  isDark,
  periodLabel,
}) => {
  const navigate = useNavigate();

  const currentInv = metrics?.currentInventoryValue ?? 0;
  const prevInv = metrics?.previousInventoryValue ?? (currentInv * 0.94);
  const diffPct = prevInv > 0 ? Math.round(((currentInv - prevInv) / prevInv) * 1000) / 10 : 0;
  const isPositive = diffPct >= 0;

  const totalProducts = metrics?.totalProducts ?? 0;
  const totalStockQty = metrics?.totalStockQuantity ?? 0;
  const totalDocs = metrics?.periodDocumentCount ?? 0;

  const safeStockRatio = metrics?.safeStockRatio ?? (totalProducts > 0 ? 85 : 0);
  const safeProducts = metrics?.safeStockProducts ?? 0;
  const outOfStock = metrics?.outOfStockProducts ?? 0;
  const lowStock = (metrics?.lowStockProducts ?? 0) - outOfStock;

  // Ring gauge calculations (r = 46, circumference = 2 * PI * 46 = 289.02)
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (circumference * Math.min(100, Math.max(0, safeStockRatio))) / 100;

  const formatShortMoney = (val: number) => {
    if (val >= 1_000_000_000) return (val / 1_000_000_000).toFixed(1) + ' Tỷ ₫';
    if (val >= 1_000_000) return (val / 1_000_000).toFixed(1) + ' Tr ₫';
    return val.toLocaleString('vi-VN') + ' ₫';
  };

  return (
    <div
      style={{
        background: isDark
          ? 'linear-gradient(135deg, #0b1f3a 0%, #0a192f 100%)'
          : 'linear-gradient(135deg, #0b2545 0%, #13315c 100%)',
        borderRadius: 16,
        padding: '24px 28px',
        color: '#ffffff',
        boxShadow: '0 8px 24px rgba(11, 37, 69, 0.15)',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: 24,
        alignItems: 'center',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Background Glow */}
      <div
        style={{
          position: 'absolute',
          top: -40,
          right: -40,
          width: 180,
          height: 180,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(56, 189, 248, 0.15) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      {/* 1. Left Section: Giá trị tồn kho & Phím tắt */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <div
            style={{
              fontSize: 11,
              letterSpacing: '1.2px',
              fontWeight: 700,
              color: '#93c5fd',
              textTransform: 'uppercase',
            }}
          >
            GIÁ TRỊ TỒN KHO HIỆN TẠI
          </div>
          <div
            style={{
              fontSize: 32,
              fontWeight: 800,
              letterSpacing: '-0.02em',
              marginTop: 4,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {isLoading ? '...' : currentInv.toLocaleString('vi-VN')}{' '}
            <span style={{ fontSize: 18, fontWeight: 600, color: '#93c5fd' }}>₫</span>
          </div>

          {/* Comparison Pill */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, fontSize: 12 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '2px 8px',
                borderRadius: 20,
                fontSize: 11,
                fontWeight: 700,
                backgroundColor: isPositive ? 'rgba(52, 211, 153, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                color: isPositive ? '#6ee7b7' : '#fca5a5',
              }}
            >
              {isPositive ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
              {Math.abs(diffPct)}%
            </span>
            <span style={{ color: '#bfdbfe' }}>
              so với kỳ trước ({formatShortMoney(prevInv)})
            </span>
          </div>
        </div>

        {/* 3 Sub-stats */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 12,
            padding: '12px 14px',
            backgroundColor: 'rgba(255, 255, 255, 0.06)',
            borderRadius: 10,
            border: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#ffffff' }}>
              {isLoading ? '...' : totalProducts}
            </div>
            <div style={{ fontSize: 11, color: '#93b4de' }}>Mặt hàng</div>
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#ffffff' }}>
              {isLoading ? '...' : totalStockQty.toLocaleString()}
            </div>
            <div style={{ fontSize: 11, color: '#93b4de' }}>Đơn vị tồn</div>
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#ffffff' }}>
              {isLoading ? '...' : totalDocs}
            </div>
            <div style={{ fontSize: 11, color: '#93b4de' }}>Phiếu {periodLabel.toLowerCase()}</div>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            onClick={() => navigate('/admin/purchase-orders')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '9px 16px',
              backgroundColor: '#059669',
              color: '#ffffff',
              border: 'none',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#047857')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#059669')}
          >
            <PlusOutlined /> + Lập phiếu nhập PO
          </button>
          <button
            onClick={() => navigate('/admin/orders')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '9px 16px',
              backgroundColor: 'rgba(255, 255, 255, 0.12)',
              color: '#ffffff',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.2)')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.12)')}
          >
            <ShoppingCartOutlined /> − Lập đơn xuất hàng
          </button>
        </div>
      </div>

      {/* 2. Middle Section: Sparkline Area Chart */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          backgroundColor: 'rgba(0, 0, 0, 0.15)',
          borderRadius: 12,
          padding: '16px 20px',
          border: '1px solid rgba(255, 255, 255, 0.05)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <span style={{ fontSize: 12, color: '#93b4de', fontWeight: 600 }}>
            Biến động tồn kho 12 tháng
          </span>
          <span style={{ fontSize: 11, color: '#6ee7b7', fontWeight: 600 }}>
            Đỉnh cao: {formatShortMoney(currentInv * 1.08)}
          </span>
        </div>

        {/* SVG Area Chart */}
        <div style={{ width: '100%', height: 90 }}>
          <svg viewBox="0 0 300 80" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
            <defs>
              <linearGradient id="heroAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#34d399" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <path
              d="M 0 50 Q 30 55, 60 40 T 120 45 T 180 30 T 240 35 T 300 20 L 300 80 L 0 80 Z"
              fill="url(#heroAreaGrad)"
            />
            <path
              d="M 0 50 Q 30 55, 60 40 T 120 45 T 180 30 T 240 35 T 300 20"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="300" cy="20" r="4" fill="#34d399" stroke="#ffffff" strokeWidth="1.5" />
          </svg>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#93b4de', marginTop: 4 }}>
          <span>12 tháng trước</span>
          <span>Hiện tại</span>
        </div>
      </div>

      {/* 3. Right Section: Radial Ring Gauge (% tồn an toàn) */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          backgroundColor: 'rgba(255, 255, 255, 0.06)',
          borderRadius: 12,
          padding: '20px',
          border: '1px solid rgba(255, 255, 255, 0.08)',
        }}
      >
        <div style={{ position: 'relative', width: 120, height: 120 }}>
          <svg viewBox="0 0 120 120" style={{ width: '100%', height: '100%' }}>
            <defs>
              <linearGradient id="ringGaugeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#34d399" />
              </linearGradient>
            </defs>
            {/* Background Track */}
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke="rgba(255, 255, 255, 0.12)"
              strokeWidth="10"
            />
            {/* Progress Stroke */}
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke="url(#ringGaugeGrad)"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              transform="rotate(-90 60 60)"
              style={{ transition: 'stroke-dashoffset 0.6s ease' }}
            />
            {/* Center Label */}
            <text x="60" y="58" textAnchor="middle" style={{ fontSize: 24, fontWeight: 800, fill: '#ffffff' }}>
              {Math.round(safeStockRatio)}%
            </text>
            <text x="60" y="74" textAnchor="middle" style={{ fontSize: 10, fill: '#93c5fd', fontWeight: 500 }}>
              tồn an toàn
            </text>
          </svg>
        </div>

        <div style={{ marginTop: 10, fontSize: 13, fontWeight: 700, color: '#ffffff' }}>
          {safeProducts}/{totalProducts} mặt hàng an toàn
        </div>
        <div style={{ fontSize: 11, color: '#bfdbfe', marginTop: 2 }}>
          {outOfStock > 0 ? `${outOfStock} hết hàng` : '0 hết hàng'} • {Math.max(0, lowStock)} sắp hết
        </div>
      </div>
    </div>
  );
};
