import React, { useState } from 'react';
import { Typography, Row, Col, Button, message } from 'antd';
import { FileExcelOutlined } from '@ant-design/icons';
import { InventoryList } from '../components/InventoryList';
import { LowStockAlert } from '../components/LowStockAlert';
import { downloadInventoryExcel } from '../inventoryApi';
import { useAppSelector } from '../../../store/hooks';

const { Title } = Typography;

export const InventoryManagementPage: React.FC = () => {
  const { accessToken } = useAppSelector((state) => state.auth);
  const [exporting, setExporting] = useState(false);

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

  return (
    <div style={{ padding: '24px' }}>
      <Row justify="space-between" align="middle" style={{ marginBottom: '24px' }}>
        <Col>
          <Title level={2} style={{ margin: 0 }}>Quản lý kho</Title>
        </Col>
        <Col>
          <Button
            icon={<FileExcelOutlined style={{ color: '#52c41a' }} />}
            onClick={handleExportExcel}
            loading={exporting}
          >
            Xuất Báo Cáo Excel
          </Button>
        </Col>
      </Row>

      <Row gutter={[24, 24]}>
        <Col xs={24} lg={18}>
          <div style={{ background: '#fff', padding: '24px', borderRadius: '8px' }}>
            <InventoryList />
          </div>
        </Col>
        <Col xs={24} lg={6}>
          <LowStockAlert />
        </Col>
      </Row>
    </div>
  );
};

export default InventoryManagementPage;
