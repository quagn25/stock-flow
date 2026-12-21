import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Switch, message, Typography, Input, Select } from 'antd';
import { EditOutlined, SearchOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useGetProductsQuery, useToggleProductStatusMutation } from '../productApi';
import { useGetCategoriesQuery } from '../../categories/categoryApi';
import { ConfirmAction } from '../../../components/common';
import type { ProductDto, ProductListQuery } from '../types';

const { Text } = Typography;

interface ProductListProps {
  onEdit: (product: ProductDto) => void;
  canEdit?: boolean;
}

const ProductList: React.FC<ProductListProps> = ({ onEdit, canEdit = true }) => {
  const [queryParams, setQueryParams] = useState<ProductListQuery>({});
  const [searchTerm, setSearchTerm] = useState('');
  
  const { data: products = [], isLoading, isFetching } = useGetProductsQuery(queryParams);
  const { data: categories = [] } = useGetCategoriesQuery();
  const [toggleStatus] = useToggleProductStatusMutation();

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setQueryParams(prev => ({ ...prev, search: searchTerm || undefined }));
    }, 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const handleToggleStatus = async (id: number, checked: boolean) => {
    try {
      await toggleStatus(id).unwrap();
      message.success(`Đã ${checked ? 'mở khóa' : 'khóa'} sản phẩm`);
    } catch {
      message.error('Có lỗi xảy ra khi đổi trạng thái');
    }
  };

  const columns: ColumnsType<ProductDto> = [
    {
      title: 'SKU',
      dataIndex: 'sku',
      key: 'sku',
      width: 120,
      sorter: (a, b) => a.sku.localeCompare(b.sku),
      render: (text) => <Text strong>{text}</Text>,
    },
    {
      title: 'Tên sản phẩm',
      dataIndex: 'name',
      key: 'name',
      sorter: (a, b) => a.name.localeCompare(b.name),
    },
    {
      title: 'Danh mục',
      dataIndex: 'categoryName',
      key: 'categoryName',
      width: 150,
    },
    ...(canEdit
      ? [
          {
            title: 'Giá nhập',
            dataIndex: 'costPrice',
            key: 'costPrice',
            width: 120,
            align: 'right' as const,
            render: (price: number) => price.toLocaleString('vi-VN') + ' đ',
            sorter: (a: ProductDto, b: ProductDto) => a.costPrice - b.costPrice,
          },
        ]
      : []),
    {
      title: 'Giá bán',
      dataIndex: 'sellingPrice',
      key: 'sellingPrice',
      width: 120,
      align: 'right',
      render: (price: number) => price.toLocaleString('vi-VN') + ' đ',
      sorter: (a, b) => a.sellingPrice - b.sellingPrice,
    },
    {
      title: 'Trạng thái',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 120,
      filters: [
        { text: 'Hoạt động', value: true },
        { text: 'Bị khóa', value: false },
      ],
      // Because we fetch all and filter in frontend by antd if not using backend pagination,
      // but if we want backend filtering we would update queryParams.
      // Currently our useGetProductsQuery returns all matching the query, so onFilter works in-memory on the fetched subset.
      onFilter: (value, record) => record.isActive === value,
      render: (isActive: boolean, record) => (
        <ConfirmAction
          title={isActive ? 'Khóa sản phẩm này?' : 'Mở khóa sản phẩm này?'}
          description={`Sản phẩm "${record.name}" sẽ ${isActive ? 'ẩn khỏi bán hàng và POS' : 'hiển thị lại để bán'}.`}
          danger={isActive}
          disabled={!canEdit}
          onConfirm={() => handleToggleStatus(record.id, !isActive)}
        >
          <Switch
            checked={isActive}
            disabled={!canEdit}
            checkedChildren="Bật"
            unCheckedChildren="Tắt"
            aria-label={isActive ? 'Khóa sản phẩm' : 'Mở khóa sản phẩm'}
            title={isActive ? 'Khóa sản phẩm' : 'Mở khóa sản phẩm'}
          />
        </ConfirmAction>
      ),
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 150,
      render: (dateString: string) => new Date(dateString).toLocaleDateString('vi-VN'),
      sorter: (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    },
    ...(canEdit
      ? [
          {
            title: 'Hành động',
            key: 'action',
            width: 100,
            render: (_: unknown, record: ProductDto) => (
              <Space size="middle">
                <Button
                  type="text"
                  icon={<EditOutlined />}
                  onClick={() => onEdit(record)}
                  aria-label="Chỉnh sửa"
                  title="Chỉnh sửa"
                />
              </Space>
            ),
          },
        ]
      : []),
  ];

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      <Space wrap>
        <Input
          placeholder="Tìm kiếm theo SKU, tên..."
          prefix={<SearchOutlined />}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ width: 300 }}
          allowClear
        />
        <Select
          placeholder="Tất cả danh mục"
          allowClear
          style={{ width: 200 }}
          options={categories.map(c => ({ label: c.name, value: c.id }))}
          onChange={(value) => setQueryParams(prev => ({ ...prev, categoryId: value || undefined }))}
          showSearch
          filterOption={(input, option) =>
            (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
          }
        />
      </Space>
      
      <Table
        columns={columns}
        dataSource={products}
        rowKey="id"
        loading={isLoading || isFetching}
        pagination={{
          defaultPageSize: 10,
          showSizeChanger: true,
          showTotal: (total) => `Tổng cộng ${total} sản phẩm`,
        }}
        bordered
        size="middle"
        scroll={{ x: 'max-content' }}
      />
    </Space>
  );
};

export default ProductList;
