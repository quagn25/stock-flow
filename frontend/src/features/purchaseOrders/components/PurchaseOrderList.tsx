import React, { useState } from 'react';
import { Table, Tag, Button, Space, Input, Select, message, Popconfirm } from 'antd';
import {
  EditOutlined,
  FileDoneOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  PrinterOutlined,
} from '@ant-design/icons';
import { 
  useGetPurchaseOrdersQuery,
  useConfirmPurchaseOrderMutation,
  useCancelPurchaseOrderMutation,
  useReceivePurchaseOrderMutation
} from '../purchaseOrderApi';
import { useGetSuppliersQuery } from '../../suppliers/supplierApi';
import { PurchaseOrderStatus } from '../types';
import type { PurchaseOrderDto } from '../types';
import WarehouseDocumentPrintModal from '../../../components/common/WarehouseDocumentPrintModal';
import dayjs from 'dayjs';

const { Search } = Input;
const { Option } = Select;

interface PurchaseOrderListProps {
  onEdit: (po: PurchaseOrderDto) => void;
  canEdit?: boolean;
}

const PurchaseOrderList: React.FC<PurchaseOrderListProps> = ({ onEdit, canEdit = true }) => {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [supplierId, setSupplierId] = useState<number | undefined>(undefined);
  const [status, setStatus] = useState<PurchaseOrderStatus | undefined>(undefined);
  const [selectedPOForPrint, setSelectedPOForPrint] = useState<PurchaseOrderDto | null>(null);

  const { data: pos, isLoading, isFetching } = useGetPurchaseOrdersQuery({ searchTerm, supplierId, status });
  const { data: suppliers } = useGetSuppliersQuery({ isActive: true });
  
  const [confirmPO] = useConfirmPurchaseOrderMutation();
  const [cancelPO] = useCancelPurchaseOrderMutation();
  const [receivePO] = useReceivePurchaseOrderMutation();

  const handleConfirm = async (id: number) => {
    try {
      await confirmPO(id).unwrap();
      message.success('Đã xác nhận đơn hàng.');
    } catch (error: unknown) {
      const err = error as { data?: { message?: string } };
      message.error(err.data?.message || 'Lỗi khi xác nhận đơn hàng.');
    }
  };

  const handleCancel = async (id: number) => {
    try {
      await cancelPO(id).unwrap();
      message.success('Đã hủy đơn hàng.');
    } catch (error: unknown) {
      const err = error as { data?: { message?: string } };
      message.error(err.data?.message || 'Lỗi khi hủy đơn hàng.');
    }
  };

  const handleReceive = async (id: number) => {
    try {
      await receivePO(id).unwrap();
      message.success('Đã nhận hàng thành công.');
    } catch (error: unknown) {
      const err = error as { data?: { message?: string } };
      message.error(err.data?.message || 'Lỗi khi nhận hàng.');
    }
  };

  const renderStatus = (status: PurchaseOrderStatus | string | number) => {
    switch (status) {
      case PurchaseOrderStatus.Draft:
      case 'Draft':
      case '1':
        return <Tag color="default">Nháp</Tag>;
      case PurchaseOrderStatus.Ordered:
      case 'Ordered':
      case '2':
        return <Tag color="processing">Đã đặt</Tag>;
      case PurchaseOrderStatus.Received:
      case 'Received':
      case '3':
        return <Tag color="success">Đã nhận</Tag>;
      case PurchaseOrderStatus.Cancelled:
      case 'Cancelled':
      case '4':
        return <Tag color="error">Đã hủy</Tag>;
      default:
        return <Tag>{status}</Tag>;
    }
  };

  const columns = [
    {
      title: 'Mã PO',
      dataIndex: 'poCode',
      key: 'poCode',
      render: (text: string, record: PurchaseOrderDto) => (
        <a onClick={() => onEdit(record)}>{text}</a>
      )
    },
    {
      title: 'Nhà cung cấp',
      dataIndex: 'supplierName',
      key: 'supplierName',
    },
    ...(canEdit
      ? [
          {
            title: 'Tổng tiền',
            dataIndex: 'totalAmount',
            key: 'totalAmount',
            render: (amount: number) =>
              new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount),
          },
        ]
      : []),
    {
      title: 'Ngày dự kiến',
      dataIndex: 'expectedDeliveryDate',
      key: 'expectedDeliveryDate',
      render: (date: string) => date ? dayjs(date).format('DD/MM/YYYY') : '-',
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: renderStatus,
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_text: unknown, record: PurchaseOrderDto) => {
        const status = record.status as unknown;
        const isDraft = status === PurchaseOrderStatus.Draft || status === 'Draft' || status === '1' || status === 1;
        const isOrdered = status === PurchaseOrderStatus.Ordered || status === 'Ordered' || status === '2' || status === 2;

        return (
          <Space size="small">
            {canEdit && isDraft && (
              <Button size="small" type="primary" ghost icon={<EditOutlined />} onClick={() => onEdit(record)}>Sửa</Button>
            )}
            {canEdit && isDraft && (
              <Popconfirm title="Bạn có chắc muốn xác nhận đặt hàng?" onConfirm={() => handleConfirm(record.id)}>
                <Button size="small" type="primary" icon={<CheckCircleOutlined />}>Xác nhận</Button>
              </Popconfirm>
            )}
            {canEdit && isOrdered && (
              <Popconfirm title="Xác nhận đã nhận đủ hàng và nhập kho?" onConfirm={() => handleReceive(record.id)}>
                <Button size="small" style={{ backgroundColor: '#52c41a', color: 'white' }} icon={<FileDoneOutlined />}>Nhận hàng</Button>
              </Popconfirm>
            )}
            {canEdit && (isDraft || isOrdered) && (
              <Popconfirm title="Bạn có chắc chắn muốn hủy đơn này?" onConfirm={() => handleCancel(record.id)}>
                <Button size="small" danger icon={<CloseCircleOutlined />}>Hủy</Button>
              </Popconfirm>
            )}
            <Button
              size="small"
              icon={<PrinterOutlined />}
              onClick={() => setSelectedPOForPrint(record)}
            >
              In phiếu
            </Button>
          </Space>
        );
      },
    },
  ];

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="large">
      <Space wrap>
        <Search
          placeholder="Tìm theo mã PO..."
          onSearch={(value) => setSearchTerm(value)}
          enterButton
          style={{ width: 250 }}
          allowClear
        />
        <Select
          placeholder="Tất cả Nhà cung cấp"
          style={{ width: 200 }}
          allowClear
          onChange={(value) => setSupplierId(value)}
          showSearch
          optionFilterProp="label"
          options={suppliers?.map((s) => ({ value: s.id, label: s.name }))}
          filterOption={(input, option) =>
            String(option?.label ?? '').toLowerCase().includes(input.toLowerCase())
          }
        />
        <Select
          placeholder="Tất cả Trạng thái"
          style={{ width: 150 }}
          allowClear
          onChange={(value) => setStatus(value)}
        >
          <Option value={PurchaseOrderStatus.Draft}>Nháp</Option>
          <Option value={PurchaseOrderStatus.Ordered}>Đã đặt</Option>
          <Option value={PurchaseOrderStatus.Received}>Đã nhận</Option>
          <Option value={PurchaseOrderStatus.Cancelled}>Đã hủy</Option>
        </Select>
      </Space>

      <Table
        columns={columns}
        dataSource={pos}
        rowKey="id"
        loading={isLoading || isFetching}
        pagination={{ pageSize: 10 }}
        scroll={{ x: 'max-content' }}
      />

      {selectedPOForPrint && (
        <WarehouseDocumentPrintModal
          visible={!!selectedPOForPrint}
          onClose={() => setSelectedPOForPrint(null)}
          type="inbound"
          documentCode={selectedPOForPrint.poCode}
          documentDate={selectedPOForPrint.receivedDate || selectedPOForPrint.createdAt}
          partnerName={selectedPOForPrint.supplierName}
          items={(selectedPOForPrint.items || []).map((i) => ({
            id: i.productId,
            sku: i.sku,
            name: i.productName,
            unit: 'Kg',
            quantityOrder: i.quantity,
            quantityActual: i.quantity,
            unitPrice: i.unitCost,
            subTotal: i.subTotal,
          }))}
          subTotal={selectedPOForPrint.totalAmount}
          totalAmount={selectedPOForPrint.totalAmount}
        />
      )}
    </Space>
  );
};

export default PurchaseOrderList;
