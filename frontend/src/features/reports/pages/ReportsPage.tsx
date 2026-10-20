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
import type { ReportDateRangeQuery } from '../types';
import { ReportDateFilter } from '../components/ReportDateFilter';
import { RevenueTab } from '../components/RevenueTab';
import { SalesOverviewTab } from '../components/SalesOverviewTab';
import { TopProductsTab } from '../components/TopProductsTab';
import { InventoryTab } from '../components/InventoryTab';
import { PurchaseTab } from '../components/PurchaseTab';
import { PaymentTab } from '../components/PaymentTab';
import { CustomerTab } from '../components/CustomerTab';

const { Title, Paragraph } = Typography;

export const ReportsPage: React.FC = () => {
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
    <div style={{ padding: '24px' }}>
      <div style={{ marginBottom: 24 }}>
        <Title level={2} style={{ marginBottom: 8 }}>Báo Cáo & Phân Tích</Title>
        <Paragraph type="secondary">
          Tổng quan số liệu kinh doanh, hiệu suất bán hàng, tồn kho và tài chính hệ thống.
        </Paragraph>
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
