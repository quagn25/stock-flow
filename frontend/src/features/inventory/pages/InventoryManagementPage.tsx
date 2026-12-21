import React, { useMemo, useState } from 'react';
import { Typography, Row, Col, Button, message, Tabs, Card, Table, Tag, Empty, Segmented } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  FileExcelOutlined,
  InboxOutlined,
  HistoryOutlined,
  FieldTimeOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { InventoryList } from '../components/InventoryList';
import { LowStockAlert } from '../components/LowStockAlert';
import GlobalInventoryAuditTable from '../components/GlobalInventoryAuditTable';
import { downloadInventoryExcel, useGetExpiringBatchesQuery } from '../inventoryApi';
import { useGetProductsQuery } from '../../products/productApi';
import type { InventoryBatchDto } from '../types';
import { useAppSelector } from '../../../store/hooks';

const { Title, Text } = Typography;

const getBatchStatusTag = (status: string | number) => {
  const s = String(status ?? '').toLowerCase();
  if (s === 'active' || s === '1') return <Tag color="green">Đang bán</Tag>;
  if (s === 'depleted' || s === '2') return <Tag color="default">Đã hết</Tag>;
  if (s === 'expired' || s === '3') return <Tag color="red">Hết hạn</Tag>;
  if (s === 'quarantined' || s === '4') return <Tag color="orange">Cách ly</Tag>;
  return <Tag>{String(status)}</Tag>;
};

export const InventoryManagementPage: React.FC = () => {
  const { user, accessToken } = useAppSelector((state) => state.auth);
  const isAdmin = user?.roles?.includes('Admin') ?? false;
  const [exporting, setExporting] = useState(false);
  const [activeTab, setActiveTab] = useState('stock');
  const [expiryDays, setExpiryDays] = useState<number>(30);

  const { data: expiringBatches = [], isLoading: isBatchesLoading } = useGetExpiringBatchesQuery(expiryDays, {
    skip: activeTab !== 'fefo',
  });
  const { data: products = [] } = useGetProductsQuery({}, { skip: activeTab !== 'fefo' });

  const productMap = useMemo(() => {
    const map = new Map<number, { name: string; sku: string }>();
    products.forEach((p) => map.set(p.id, { name: p.name, sku: p.sku }));
    return map;
  }, [products]);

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

  const batchColumns: ColumnsType<InventoryBatchDto> = [
    {
      title: 'Sản phẩm',
      dataIndex: 'productId',
      key: 'productId',
      render: (productId: number) => {
        const info = productMap.get(productId);
        return (
          <div>
            <Text strong>{info?.name || `Sản phẩm #${productId}`}</Text>
            {info?.sku && (
              <div style={{ fontSize: 11.5, color: '#64748b' }}>SKU: {info.sku}</div>
            )}
          </div>
        );
      },
    },
    {
      title: 'Mã lô',
      dataIndex: 'batchNumber',
      key: 'batchNumber',
      render: (code: string) => <Tag>{code}</Tag>,
    },
    {
      title: 'Hạn sử dụng',
      dataIndex: 'expiryDate',
      key: 'expiryDate',
      render: (date: string | null) => (date ? dayjs(date).format('DD/MM/YYYY') : '—'),
    },
    {
      title: 'Còn lại',
      dataIndex: 'daysUntilExpiry',
      key: 'daysUntilExpiry',
      render: (days: number | null) => {
        if (days === null || days === undefined) return '—';
        if (days < 0) return <Tag color="red">Quá hạn {Math.abs(days)} ngày</Tag>;
        if (days <= 7) return <Tag color="red">{days} ngày</Tag>;
        if (days <= 30) return <Tag color="orange">{days} ngày</Tag>;
        return <Tag color="green">{days} ngày</Tag>;
      },
    },
    {
      title: 'Khả dụng / Tổng',
      key: 'quantity',
      align: 'right',
      render: (_, record) => (
        <span style={{ fontVariantNumeric: 'tabular-nums' }}>
          <strong>{record.availableQuantity}</strong> / {record.quantity}
        </span>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status) => getBatchStatusTag(status),
    },
  ];

  const tabItems = [
    {
      key: 'stock',
      label: (
        <span style={{ fontSize: '14px', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 6 }}>
          <InboxOutlined />
          Số dư &amp; Kiểm kê tồn kho
        </span>
      ),
      children: (
        <Row gutter={[16, 16]}>
          <Col xs={24} lg={18}>
            <Card style={{ borderRadius: '10px' }} styles={{ body: { padding: '16px' } }}>
              <InventoryList />
            </Card>
          </Col>
          <Col xs={24} lg={6}>
            <LowStockAlert />
          </Col>
        </Row>
      ),
    },
    {
      key: 'fefo',
      label: (
        <span style={{ fontSize: '14px', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 6 }}>
          <FieldTimeOutlined />
          Lô hàng &amp; Hạn dùng (FEFO)
        </span>
      ),
      children: (
        <Card
          style={{ borderRadius: '10px' }}
          styles={{ body: { padding: '16px' } }}
          title="Theo dõi lô sắp hết hạn (ưu tiên xuất trước - FEFO)"
          extra={
            <Segmented
              size="small"
              value={expiryDays}
              onChange={(val) => setExpiryDays(Number(val))}
              options={[
                { label: '7 ngày', value: 7 },
                { label: '30 ngày', value: 30 },
                { label: '60 ngày', value: 60 },
              ]}
            />
          }
        >
          <Table<InventoryBatchDto>
            rowKey="id"
            columns={batchColumns}
            dataSource={expiringBatches}
            loading={isBatchesLoading}
            scroll={{ x: 'max-content' }}
            pagination={{ pageSize: 15, showSizeChanger: true }}
            locale={{
              emptyText: <Empty description={`Không có lô hàng nào sắp hết hạn trong ${expiryDays} ngày tới`} />,
            }}
          />
        </Card>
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
        <Card style={{ borderRadius: '10px' }} styles={{ body: { padding: '16px' } }}>
          <GlobalInventoryAuditTable />
        </Card>
      ),
    },
  ];

  return (
    <div>
      <Row justify="space-between" align="middle" gutter={[12, 12]} style={{ marginBottom: '16px' }}>
        <Col>
          <Title level={2} style={{ margin: 0 }}>
            Quản lý kho
          </Title>
          <Text type="secondary" style={{ fontSize: '13px' }}>
            Theo dõi lượng tồn kho thực tế, hạn sử dụng theo lô (FEFO), cảnh báo thiếu hàng và sổ nhật ký xuất nhập kho.
          </Text>
        </Col>
        {isAdmin && (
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
        )}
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
