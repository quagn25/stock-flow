import React, { useState } from 'react';
import { Typography, Tabs } from 'antd';
import {
  DollarOutlined,
  ShoppingOutlined,
  TrophyOutlined,
  InboxOutlined,
  FileTextOutlined,
  CreditCardOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import type { ReportDateRangeQuery } from '../../features/reports/types';
import { ReportDateFilter } from './reports/ReportDateFilter';
import { RevenueTab } from './reports/RevenueTab';
import { SalesOverviewTab } from './reports/SalesOverviewTab';
import { TopProductsTab } from './reports/TopProductsTab';
import { InventoryTab } from './reports/InventoryTab';
import { PurchaseTab } from './reports/PurchaseTab';
import { PaymentTab } from './reports/PaymentTab';
import { CustomerTab } from './reports/CustomerTab';

const { Title, Paragraph } = Typography;

const ReportsPage: React.FC = () => {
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
      key: 'purchases',
      label: (
        <span>
          <FileTextOutlined />
          Nhập Hàng
        </span>
      ),
      children: <PurchaseTab filter={filter} />,
    },
    {
      key: 'payments',
      label: (
        <span>
          <CreditCardOutlined />
          Thanh Toán
        </span>
      ),
      children: <PaymentTab filter={filter} />,
    },
    {
      key: 'customers',
      label: (
        <span>
          <TeamOutlined />
          Khách Hàng
        </span>
      ),
      children: <CustomerTab filter={filter} />,
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Title level={2} style={{ marginBottom: 4 }}>Trung Tâm Báo Cáo & Thống Kê</Title>
        <Paragraph type="secondary">
          Phân tích chi tiết doanh thu, hiệu suất bán hàng, tình trạng kho vận và hành vi khách hàng.
        </Paragraph>
      </div>

      {/* Bộ lọc thời gian dùng chung (Tồn kho hiển thị real-time không cần lọc thời gian) */}
      {activeTab !== 'inventory' && (
        <ReportDateFilter
          filter={filter}
          onFilterChange={setFilter}
          showGroupBy={activeTab === 'revenue'}
        />
      )}

      {/* Tabs nội dung */}
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        type="card"
        items={tabItems}
      />
    </div>
  );
};

export default ReportsPage;
