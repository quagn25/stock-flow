import React, { useState } from 'react';
import { Typography, Tabs, Button } from 'antd';
import {
  DollarOutlined,
  ShoppingOutlined,
  TrophyOutlined,
  InboxOutlined,
  FileTextOutlined,
  CreditCardOutlined,
  TeamOutlined,
  CalculatorOutlined,
  ArrowRightOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import type { ReportDateRangeQuery } from '../types';
import { ReportDateFilter } from '../components/ReportDateFilter';
import { RevenueTab } from '../components/RevenueTab';
import { SalesOverviewTab } from '../components/SalesOverviewTab';
import { TopProductsTab } from '../components/TopProductsTab';
import { InventoryTab } from '../components/InventoryTab';
import { PurchaseTab } from '../components/PurchaseTab';
import { PaymentTab } from '../components/PaymentTab';
import { CustomerTab } from '../components/CustomerTab';
import { useTheme } from '../../../context/ThemeContext';

const { Title, Paragraph } = Typography;

export const ReportsPage: React.FC = () => {
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const [activeTab, setActiveTab] = useState<string>('revenue');
  const [filter, setFilter] = useState<ReportDateRangeQuery>({
    groupBy: 'Day',
  });

  const tabItems = [
    {
      key: 'revenue',
      label: (
        <span>
          <DollarOutlined />
          Doanh Thu
        </span>
      ),
      children: <RevenueTab filter={filter} />,
    },
    {
      key: 'sales',
      label: (
        <span>
          <ShoppingOutlined />
          Bán Hàng
        </span>
      ),
      children: <SalesOverviewTab filter={filter} />,
    },
    {
      key: 'top-products',
      label: (
        <span>
          <TrophyOutlined />
          Top Sản Phẩm
        </span>
      ),
      children: <TopProductsTab filter={filter} />,
    },
    {
      key: 'inventory',
      label: (
        <span>
          <InboxOutlined />
          Tồn Kho
        </span>
      ),
      children: <InventoryTab />,
    },
    {
      key: 'purchase',
      label: (
        <span>
          <FileTextOutlined />
          Nhập Hàng
        </span>
      ),
      children: <PurchaseTab filter={filter} />,
    },
    {
      key: 'payment',
      label: (
        <span>
          <CreditCardOutlined />
          Thanh Toán
        </span>
      ),
      children: <PaymentTab filter={filter} />,
    },
    {
      key: 'customer',
      label: (
        <span>
          <TeamOutlined />
          Khách Hàng
        </span>
      ),
      children: <CustomerTab filter={filter} />,
    },
  ];

  // Không hiển thị bộ lọc thời gian đối với tab Tồn Kho (vì là số liệu thời điểm thực)
  const showDateFilter = activeTab !== 'inventory';

  return (
    <div>
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <Title level={2} style={{ marginBottom: 8 }}>Báo Cáo & Phân Tích</Title>
          <Paragraph type="secondary" style={{ marginBottom: 0 }}>
            Tổng quan số liệu kinh doanh, hiệu suất bán hàng, tồn kho và tài chính hệ thống.
          </Paragraph>
        </div>

        {/* XNT Quick Banner Link */}
        <div
          onClick={() => navigate('/admin/reports/xnt')}
          style={{
            cursor: 'pointer',
            padding: '12px 18px',
            borderRadius: 12,
            background: isDark
              ? 'linear-gradient(135deg, #064e3b 0%, #065f46 100%)'
              : 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)',
            border: isDark ? '1px solid #047857' : '1px solid #a7f3d0',
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 14,
            boxShadow: '0 2px 8px rgba(5, 150, 105, 0.08)',
            transition: 'all 0.2s ease',
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 8,
              backgroundColor: '#059669',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontSize: 18,
              flexShrink: 0,
            }}
          >
            <CalculatorOutlined />
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: isDark ? '#ecfdf5' : '#065f46' }}>
              Báo Cáo Tổng Hợp Xuất - Nhập - Tồn (XNT) Mới
            </div>
            <div style={{ fontSize: 11.5, color: isDark ? '#a7f3d0' : '#047857' }}>
              Bảng cân đối 4 khối, tính lãi gộp và xuất file Excel kế toán
            </div>
          </div>
          <Button
            type="primary"
            size="small"
            style={{ backgroundColor: '#059669', borderRadius: 6, fontWeight: 600 }}
          >
            Mở xem <ArrowRightOutlined />
          </Button>
        </div>
      </div>

      {showDateFilter && (
        <ReportDateFilter
          filter={filter}
          onFilterChange={(newFilter) => setFilter(newFilter)}
        />
      )}

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={tabItems}
        size="large"
        style={{ marginTop: 16 }}
      />
    </div>
  );
};

export default ReportsPage;
