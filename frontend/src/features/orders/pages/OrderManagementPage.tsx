import React, { useState } from 'react';
import { Typography, Alert, Button } from 'antd';
import type { TablePaginationConfig } from 'antd/es/table';
import type { SorterResult } from 'antd/es/table/interface';
import { useGetAdminOrdersQuery } from '../orderApi';
import type { OrderListQuery, OrderDto } from '../types';
import OrderFilters from '../components/OrderFilters';
import OrderTable from '../components/OrderTable';
import OrderDetailDrawer from '../components/OrderDetailDrawer';

const { Title } = Typography;

const getErrorMessage = (err: unknown): string => {
  if (err && typeof err === 'object' && 'data' in err) {
    const dataObj = (err as { data?: { message?: string; detail?: string } }).data;
    if (dataObj?.message) return dataObj.message;
    if (dataObj?.detail) return dataObj.detail;
  }
  return 'Đã có lỗi xảy ra khi lấy danh sách đơn hàng.';
};

export const OrderManagementPage: React.FC = () => {
  const [query, setQuery] = useState<Partial<OrderListQuery>>({
    pageNumber: 1,
    pageSize: 10,
  });
  
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);

  const { data, isLoading, isError, error, refetch } = useGetAdminOrdersQuery(query as OrderListQuery, {
    refetchOnMountOrArgChange: true,
  });

  const handleTableChange = (
    pagination: TablePaginationConfig,
    _filters: Record<string, unknown>,
    sorter: SorterResult<OrderDto> | SorterResult<OrderDto>[]
  ) => {
    const singleSorter = Array.isArray(sorter) ? sorter[0] : sorter;
    setQuery(prev => {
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

  const handleFilter = (filterValues: Partial<OrderListQuery>) => {
    setQuery(prev => ({
      ...prev,
      ...filterValues,
      pageNumber: 1, // Reset page
    }));
  };

  const handleReset = () => {
    setQuery({
      pageNumber: 1,
      pageSize: 10,
    });
  };

  const handleViewDetail = (order: OrderDto) => {
    setSelectedOrderId(order.id);
  };

  return (
    <div style={{ padding: '24px' }}>
      <Title level={2} style={{ marginBottom: 24 }}>Quản lý đơn hàng</Title>
      <OrderFilters
        initialValues={query}
        onFilter={handleFilter}
        onReset={handleReset}
      />

      {isError && (
        <Alert
          message="Lỗi tải dữ liệu"
          description={getErrorMessage(error)}
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
          action={<Button size="small" onClick={refetch}>Thử lại</Button>}
        />
      )}

      <OrderTable
        orders={data?.items || []}
        loading={isLoading}
        pagination={{
          current: query.pageNumber,
          pageSize: query.pageSize,
          total: data?.totalCount || 0,
        }}
        onChange={handleTableChange}
        onViewDetail={handleViewDetail}
      />

      <OrderDetailDrawer
        orderId={selectedOrderId}
        onClose={() => setSelectedOrderId(null)}
      />
    </div>
  );
};

export default OrderManagementPage;
