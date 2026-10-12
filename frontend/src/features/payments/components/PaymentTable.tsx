import React from 'react';
import { Table, Button, Space, Typography, Tooltip } from 'antd';
import type { TablePaginationConfig } from 'antd/es/table';
import type { SorterResult } from 'antd/es/table/interface';
import { EyeOutlined, CheckCircleOutlined, AuditOutlined, RollbackOutlined, CloseCircleOutlined } from '@ant-design/icons';
import PaymentStatusTag from './PaymentStatusTag';
import PaymentMethodTag from './PaymentMethodTag';
import type { PaymentDto } from '../types';

const { Text } = Typography;

interface Props {
  dataSource: PaymentDto[];
  loading: boolean;
  pagination: TablePaginationConfig;
  onChange: (
    pagination: TablePaginationConfig,
    filters: Record<string, unknown>,
    sorter: SorterResult<PaymentDto> | SorterResult<PaymentDto>[]
  ) => void;
  onViewDetail: (id: number) => void;
  onAction: (action: string, payment: PaymentDto) => void;
}

const PaymentTable: React.FC<Props> = ({
  dataSource,
  loading,
  pagination,
  onChange,
  onViewDetail,
  onAction,
}) => {
  const columns = [
    {
      title: 'Mã GD / ID',
      key: 'transactionCode',
      render: (_: unknown, record: PaymentDto) => (
        <div>
          <div><Text strong>#{record.id}</Text></div>
          {record.transactionCode ? (
            <Text code copyable>{record.transactionCode}</Text>
          ) : (
            <Text type="secondary">-</Text>
          )}
        </div>
      ),
    },
    {
      title: 'Đơn hàng',
      dataIndex: 'orderCode',
      key: 'orderCode',
      render: (code: string) => <Text strong>{code}</Text>,
    },
    {
      title: 'Khách hàng',
      dataIndex: 'customerName',
      key: 'customerName',
    },
    {
      title: 'Phương thức',
      dataIndex: 'method',
      key: 'method',
      render: (_: unknown, record: PaymentDto) => <PaymentMethodTag method={record.method} />,
    },
    {
      title: 'Số tiền',
      dataIndex: 'amount',
      key: 'amount',
      sorter: true,
      render: (amount: number) => (
        <Text strong style={{ color: '#3f8600' }}>
          {amount.toLocaleString('vi-VN')} đ
        </Text>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      sorter: true,
      render: (_: unknown, record: PaymentDto) => <PaymentStatusTag status={record.status} />,
    },
    {
      title: 'Ngày tạo / TT',
      key: 'dates',
      render: (_: unknown, record: PaymentDto) => (
        <div style={{ fontSize: 12 }}>
          <div>Tạo: {new Date(record.createdAt).toLocaleDateString('vi-VN')}</div>
          {record.paidAt && (
            <div style={{ color: '#52c41a' }}>TT: {new Date(record.paidAt).toLocaleDateString('vi-VN')}</div>
          )}
        </div>
      ),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_: unknown, record: PaymentDto) => {
        const actions = record.allowedActions || [];
        return (
          <Space size="small">
            <Tooltip title="Xem chi tiết & lịch sử">
              <Button
                size="small"
                icon={<EyeOutlined />}
                onClick={() => onViewDetail(record.id)}
              />
            </Tooltip>

            {actions.includes('confirm-cod') && (
              <Tooltip title="Xác nhận thu tiền COD">
                <Button
                  size="small"
                  type="primary"
                  icon={<CheckCircleOutlined />}
                  onClick={() => onAction('confirm-cod', record)}
                >
                  Thu tiền
                </Button>
              </Tooltip>
            )}

            {actions.includes('verify-bank-transfer') && (
              <Tooltip title="Đối soát chuyển khoản">
                <Button
                  size="small"
                  type="primary"
                  icon={<AuditOutlined />}
                  onClick={() => onAction('verify-bank-transfer', record)}
                >
                  Đối soát
                </Button>
              </Tooltip>
            )}

            {actions.includes('mark-failed') && (
              <Tooltip title="Đánh dấu thất bại">
                <Button
                  size="small"
                  danger
                  icon={<CloseCircleOutlined />}
                  onClick={() => onAction('mark-failed', record)}
                >
                  Thất bại
                </Button>
              </Tooltip>
            )}

            {actions.includes('refund') && (
              <Tooltip title="Hoàn tiền đơn hàng">
                <Button
                  size="small"
                  danger
                  icon={<RollbackOutlined />}
                  onClick={() => onAction('refund', record)}
                >
                  Hoàn tiền
                </Button>
              </Tooltip>
            )}
          </Space>
        );
      },
    },
  ];

  return (
    <Table
      columns={columns}
      dataSource={dataSource}
      rowKey="id"
      loading={loading}
      pagination={pagination}
      onChange={onChange}
      scroll={{ x: 1000 }}
    />
  );
};

export default PaymentTable;
