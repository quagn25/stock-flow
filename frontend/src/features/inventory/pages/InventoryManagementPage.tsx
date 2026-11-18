import React, { useState } from 'react';
import { Typography, Row, Col, Button, message, Tabs, Card } from 'antd';
import {
  FileExcelOutlined,
  InboxOutlined,
  HistoryOutlined,
} from '@ant-design/icons';
import { InventoryList } from '../components/InventoryList';
import { LowStockAlert } from '../components/LowStockAlert';
import GlobalInventoryAuditTable from '../components/GlobalInventoryAuditTable';
import { downloadInventoryExcel } from '../inventoryApi';
import { useAppSelector } from '../../../store/hooks';

const { Title, Text } = Typography;

export const InventoryManagementPage: React.FC = () => {
  const { accessToken } = useAppSelector((state) => state.auth);
  const [exporting, setExporting] = useState(false);
  const [activeTab, setActiveTab] = useState('stock');

  const handleExportExcel = async () => {
    try {
      setExporting(true);
      await downloadInventoryExcel(accessToken);
      message.success('Đã xuất báo cáo tồn kho Excel thành công!');
    } catch {
      message.error('Không thể xuất báo cáo tồn kho. Vui lòng thử lại sau.');
    } finally {
      setExporting(false);
    }
  };

  const tabItems = [
    {
      key: 'stock',
      label: (
        <span style={{ fontSize: '14px', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 6 }}>
          <InboxOutlined />
          Số dư & Kiểm kê tồn kho
        </span>
      ),
      children: (
        <Row gutter={[24, 24]}>
          <Col xs={24} lg={18}>
            <div style={{ background: '#fff', padding: '20px', borderRadius: '10px', border: '1px solid #f0f0f0' }}>
              <InventoryList />
            </div>
          </Col>
          <Col xs={24} lg={6}>
            <LowStockAlert />
          </Col>
        </Row>
      ),
    },
    {
      key: 'audit',
      label: (
        <span style={{ fontSize: '14px', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 6 }}>
          <HistoryOutlined />
          Sổ nhật ký giao dịch kho
        </span>
      ),
      children: (
        <Card style={{ borderRadius: '10px' }} bodyStyle={{ padding: '20px' }}>
          <GlobalInventoryAuditTable />
        </Card>
      ),
    },
  ];

  return (
    <div style={{ padding: '24px' }}>
      <Row justify="space-between" align="middle" style={{ marginBottom: '16px' }}>
        <Col>
          <Title level={2} style={{ margin: 0 }}>
            Quản lý kho
          </Title>
          <Text type="secondary" style={{ fontSize: '13px' }}>
            Theo dõi lượng tồn kho thực tế, cảnh báo thiếu hàng và tra cứu lịch sử xuất nhập kho toàn diện.
          </Text>
        </Col>
        <Col>
          <Button
            icon={<FileExcelOutlined style={{ color: '#52c41a' }} />}
            onClick={handleExportExcel}
            loading={exporting}
            style={{ borderRadius: '8px', height: '38px', fontWeight: 500 }}
          >
            Xuất Báo Cáo Excel
          </Button>
        </Col>
      </Row>

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={tabItems}
        size="large"
        tabBarStyle={{ marginBottom: 20 }}
      />
    </div>
  );
};

export default InventoryManagementPage;
