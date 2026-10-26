import React from 'react';
import { Card, Button, Spin, Tag } from 'antd';
import { ArrowDownOutlined, ArrowUpOutlined, ArrowRightOutlined, PrinterOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import type { RecentTransactionItem } from '../../reports/types';

interface RecentTransactionsFeedProps {
  transactions?: RecentTransactionItem[];
  isLoading: boolean;
  isDark: boolean;
}

export const RecentTransactionsFeed: React.FC<RecentTransactionsFeedProps> = ({
  transactions = [],
  isLoading,
  isDark,
}) => {
  const navigate = useNavigate();

  const cardBg = isDark ? '#111827' : '#ffffff';
  const cardBorder = isDark ? '1px solid #1f2937' : '1px solid #e2e8f0';
  const textMain = isDark ? '#f8fafc' : '#0f172a';
  const textMuted = isDark ? '#94a3b8' : '#64748b';
  const itemBg = isDark ? '#1f2937' : '#f8fafc';
  const divider = isDark ? '#374151' : '#f1f5f9';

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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, color: textMain }}>
            Phiếu giao dịch kho gần đây
          </div>
          <div style={{ fontSize: 12, color: textMuted }}>
            Nhật ký các chứng từ nhập kho NCC và xuất bán lẻ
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
            color: '#059669',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          Sổ kho <ArrowRightOutlined />
        </Button>
      </div>

      {isLoading ? (
        <div style={{ padding: '30px 0', textAlign: 'center' }}>
          <Spin />
        </div>
      ) : transactions.length === 0 ? (
        <div style={{ padding: '30px 0', textAlign: 'center', color: textMuted, fontSize: 13 }}>
          Chưa có chứng từ giao dịch kho phát sinh.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {transactions.map((tx) => {
            const isIn = tx.type === 'in';
            const color = isIn ? '#059669' : '#ea580c';
            const bgColor = isIn
              ? (isDark ? '#064e3b' : '#ecfdf5')
              : (isDark ? '#431407' : '#fff7ed');

            return (
              <div
                key={`${tx.type}-${tx.id}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 14px',
                  borderRadius: 10,
                  backgroundColor: itemBg,
                  border: `1px solid ${divider}`,
                  transition: 'background 0.2s',
                }}
              >
                {/* Left: Icon & Details */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 8,
                      backgroundColor: bgColor,
                      color: color,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 15,
                      flexShrink: 0,
                    }}
                  >
                    {isIn ? <ArrowDownOutlined /> : <ArrowUpOutlined />}
                  </div>

                  <div style={{ overflow: 'hidden' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontWeight: 600, color: textMain, fontSize: 13.5 }}>
                        {tx.partnerName}
                      </span>
                      <Tag
                        color={isIn ? 'green' : 'orange'}
                        style={{ borderRadius: 4, padding: '1px 6px', fontSize: 11, fontWeight: 600, margin: 0 }}
                      >
                        {isIn ? 'Nhập' : 'Xuất'}
                      </Tag>
                    </div>
                    <div style={{ fontSize: 11.5, color: textMuted, marginTop: 2 }}>
                      #{tx.code} • {dayjs(tx.createdAt).format('HH:mm - DD/MM/YYYY')} • {tx.itemCount} mặt hàng
                    </div>
                  </div>
                </div>

                {/* Right: Amount */}
                <div style={{ textAlign: 'right', flexShrink: 0, display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div>
                    <div
                      style={{
                        fontWeight: 700,
                        color: color,
                        fontSize: 14,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {isIn ? '+' : '−'}{tx.totalAmount.toLocaleString('vi-VN')} ₫
                    </div>
                    <div style={{ fontSize: 11, color: textMuted }}>
                      {isIn ? 'Tiền nhập' : 'Doanh số'}
                    </div>
                  </div>

                  <Button
                    size="small"
                    icon={<PrinterOutlined />}
                    onClick={() => {
                      if (isIn) {
                        navigate('/admin/purchase-orders');
                      } else {
                        navigate('/admin/orders');
                      }
                    }}
                    title="Xem chi tiết & in phiếu"
                    style={{
                      borderRadius: 6,
                      borderColor: isDark ? '#374151' : '#e2e8f0',
                      color: textMuted,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
};
