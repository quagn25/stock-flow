/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState } from 'react';
import { Table, Input, Button, Space, Tag } from 'antd';
import { EyeOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useGetCustomersQuery } from '../customerAdminApi';
import type { CustomerListQuery, CustomerSummary } from '../types';

const { Search } = Input;

const CustomerTable: React.FC = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState<CustomerListQuery>({
    pageNumber: 1,
    pageSize: 10,
  });

  const { data, isLoading } = useGetCustomersQuery(query);

  const handleTableChange = (pagination: any) => {
    setQuery({
      ...query,
      pageNumber: pagination.current,
      pageSize: pagination.pageSize,
    });
  };

  const handleSearch = (value: string) => {
    setQuery({
      ...query,
      searchTerm: value,
      pageNumber: 1,
    });
  };

  const columns = [
    {
      title: 'Mã KH',
      dataIndex: 'customerCode',
      key: 'customerCode',
      render: (text: string) => <strong>{text}</strong>,
    },
    {
      title: 'Họ và tên',
      dataIndex: 'fullName',
      key: 'fullName',
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
    },
    {
      title: 'Số điện thoại',
      dataIndex: 'phoneNumber',
      key: 'phoneNumber',
    },
    {
      title: 'Tổng đơn',
      dataIndex: 'totalOrders',
      key: 'totalOrders',
      render: (total: number) => (
        <Tag color={total > 0 ? 'blue' : 'default'}>{total} đơn</Tag>
      ),
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => new Date(date).toLocaleDateString('vi-VN'),
    },
    {
      title: 'Thao tác',
      key: 'action',
      render: (_: any, record: CustomerSummary) => (
        <Space size="middle">
          <Button
            type="primary"
            icon={<EyeOutlined />}
            size="small"
            onClick={() => navigate(`/admin/customers/${record.id}`)}
          >
            Chi tiết
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'flex-start' }}>
        <Search
          placeholder="Tìm theo tên, email, sđt..."
          allowClear
          onSearch={handleSearch}
          style={{ width: 300 }}
        />
      </div>

      <Table
        columns={columns}
        dataSource={data?.items || []}
        rowKey="id"
        loading={isLoading}
        pagination={{
          current: data?.page || data?.pageNumber || query.pageNumber || 1,
          pageSize: data?.pageSize || query.pageSize || 10,
          total: data?.totalCount || 0,
          showSizeChanger: true,
        }}
        onChange={handleTableChange}
        scroll={{ x: 'max-content' }}
      />
    </div>
  );
};

export default CustomerTable;
