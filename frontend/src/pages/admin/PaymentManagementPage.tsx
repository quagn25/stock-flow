import React, { useState } from 'react';
import { Typography, Row, Col, Card, Statistic, Alert } from 'antd';
import type { TablePaginationConfig } from 'antd/es/table';
import type { SorterResult } from 'antd/es/table/interface';
import {
  ClockCircleOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  RollbackOutlined,
} from '@ant-design/icons';
import { useGetAdminPaymentsQuery, useGetPaymentSummaryQuery } from '../../features/payments/paymentApi';
import type { PaymentDto, PaymentListQuery } from '../../features/payments/types';
import PaymentFilters from '../../features/payments/components/PaymentFilters';
import PaymentTable from '../../features/payments/components/PaymentTable';
import PaymentDetailDrawer from '../../features/payments/components/PaymentDetailDrawer';
import ConfirmCodModal from '../../features/payments/components/ConfirmCodModal';
import VerifyBankTransferModal from '../../features/payments/components/VerifyBankTransferModal';
import RefundPaymentModal from '../../features/payments/components/RefundPaymentModal';
import MarkPaymentFailedModal from '../../features/payments/components/MarkPaymentFailedModal';

const { Title } = Typography;

const getErrorMessage = (err: unknown): string => {
  if (err && typeof err === 'object' && 'data' in err) {
    const dataObj = (err as { data?: { message?: string; description?: string } }).data;
    if (dataObj?.description) return dataObj.description;
    if (dataObj?.message) return dataObj.message;
  }
  return 'Đã có lỗi xảy ra khi tải danh sách thanh toán.';
};

const PaymentManagementPage: React.FC = () => {
  const [query, setQuery] = useState<Partial<PaymentListQuery>>({
    pageNumber: 1,
    pageSize: 10,
  });

  const [selectedPaymentId, setSelectedPaymentId] = useState<number | null>(null);

  // Modals state
  const [actionPayment, setActionPayment] = useState<PaymentDto | null>(null);
  const [modalType, setModalType] = useState<'confirm-cod' | 'verify-bank-transfer' | 'refund' | 'mark-failed' | null>(null);

  const { data, isLoading, isError, error } = useGetAdminPaymentsQuery(query as PaymentListQuery, {
    refetchOnMountOrArgChange: true,
  });

  const { data: summaryData } = useGetPaymentSummaryQuery();

  const handleTableChange = (
    pagination: TablePaginationConfig,
    _filters: Record<string, unknown>,
    sorter: SorterResult<PaymentDto> | SorterResult<PaymentDto>[]
  ) => {
    const singleSorter = Array.isArray(sorter) ? sorter[0] : sorter;
    setQuery((prev) => {
      const newSortBy = singleSorter?.field ? String(singleSorter.field) : undefined;
      const newSortDirection = singleSorter?.order === 'descend' ? 'desc' : singleSorter?.order === 'ascend' ? 'asc' : undefined;
      const isSortChanged = prev.sortBy !== newSortBy || prev.sortDirection !== newSortDirection;

      return {
        ...prev,
        pageNumber: isSortChanged ? 1 : pagination.current,
        pageSize: pagination.pageSize,
        sortBy: newSortBy,
        sortDirection: newSortDirection,
      };
    });
  };

  const handleFilter = (filterValues: Partial<PaymentListQuery>) => {
    setQuery((prev) => ({
      ...prev,
      ...filterValues,
      pageNumber: 1,
    }));
  };

  const handleReset = () => {
    setQuery({
      pageNumber: 1,
      pageSize: 10,
    });
  };

  const handleAction = (action: string, payment: PaymentDto) => {
    setActionPayment(payment);
    if (action === 'confirm-cod') setModalType('confirm-cod');
    else if (action === 'verify-bank-transfer') setModalType('verify-bank-transfer');
    else if (action === 'refund') setModalType('refund');
    else if (action === 'mark-failed') setModalType('mark-failed');
  };

  // System-wide KPIs from backend summary API
  const kpis = summaryData || {
    pendingCount: 0,
    pendingAmount: 0,
    paidCount: 0,
    paidAmount: 0,
    failedCount: 0,
    refundedCount: 0,
    refundedAmount: 0,
  };

  return (
    <div style={{ padding: '0 8px' }}>
      <div style={{ marginBottom: 24 }}>
        <Title level={2} style={{ marginBottom: 8 }}>Quản lý thanh toán</Title>
        <p style={{ color: '#666' }}>Theo dõi, xác nhận thu tiền COD, đối soát chuyển khoản và xử lý hoàn tiền.</p>
      </div>

      {/* KPI Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} md={6}>
          <Card bordered={false} style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <Statistic
              title="Chờ thanh toán / Đối soát"
              value={kpis.pendingCount}
              suffix={`đơn (${kpis.pendingAmount.toLocaleString('vi-VN')} đ)`}
              valueStyle={{ color: '#faad14' }}
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card bordered={false} style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <Statistic
              title="Đã thanh toán"
              value={kpis.paidCount}
              suffix={`đơn (${kpis.paidAmount.toLocaleString('vi-VN')} đ)`}
              valueStyle={{ color: '#52c41a' }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card bordered={false} style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <Statistic
              title="Thất bại"
              value={kpis.failedCount}
              suffix="đơn"
              valueStyle={{ color: '#ff4d4f' }}
              prefix={<CloseCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card bordered={false} style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <Statistic
              title="Đã hoàn tiền (Refund)"
              value={kpis.refundedCount}
              suffix={`đơn (${kpis.refundedAmount.toLocaleString('vi-VN')} đ)`}
              valueStyle={{ color: '#722ed1' }}
              prefix={<RollbackOutlined />}
            />
          </Card>
        </Col>
      </Row>

      {/* Filters */}
      <Card style={{ marginBottom: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <PaymentFilters
          initialValues={query}
          onFilter={handleFilter}
          onReset={handleReset}
        />
      </Card>

      {/* Table & Alerts */}
      {isError && (
        <Alert
          message="Lỗi"
          description={getErrorMessage(error)}
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
        />
      )}

      <Card style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <PaymentTable
          dataSource={data?.items || []}
          loading={isLoading}
          pagination={{
            current: data?.page || 1,
            pageSize: data?.pageSize || 10,
            total: data?.totalCount || 0,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50'],
          }}
          onChange={handleTableChange}
          onViewDetail={(id) => setSelectedPaymentId(id)}
          onAction={handleAction}
        />
      </Card>

      {/* Detail Drawer */}
      <PaymentDetailDrawer
        paymentId={selectedPaymentId}
        onClose={() => setSelectedPaymentId(null)}
        onAction={(action, p) => {
          setSelectedPaymentId(null);
          handleAction(action, p);
        }}
      />

      {/* Modals */}
      <ConfirmCodModal
        payment={actionPayment}
        open={modalType === 'confirm-cod'}
        onClose={() => {
          setModalType(null);
          setActionPayment(null);
        }}
      />

      <VerifyBankTransferModal
        payment={actionPayment}
        open={modalType === 'verify-bank-transfer'}
        onClose={() => {
          setModalType(null);
          setActionPayment(null);
        }}
      />

      <RefundPaymentModal
        payment={actionPayment}
        open={modalType === 'refund'}
        onClose={() => {
          setModalType(null);
          setActionPayment(null);
        }}
      />

      <MarkPaymentFailedModal
        payment={actionPayment}
        open={modalType === 'mark-failed'}
        onClose={() => {
          setModalType(null);
          setActionPayment(null);
        }}
      />
    </div>
  );
};

export default PaymentManagementPage;
