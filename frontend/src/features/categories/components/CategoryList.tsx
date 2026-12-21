import React from 'react';
import { Table, Button, Space, Switch, message, Typography } from 'antd';
import { EditOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useGetCategoriesQuery, useToggleCategoryStatusMutation } from '../categoryApi';
import { ConfirmAction } from '../../../components/common';
import type { CategoryDto } from '../types';

const { Text } = Typography;

interface CategoryListProps {
  onEdit: (category: CategoryDto) => void;
  // Giả sử có phân quyền để hiện/ẩn nút
  canEdit?: boolean;
}

const CategoryList: React.FC<CategoryListProps> = ({ onEdit, canEdit = true }) => {
  const { data: categories = [], isLoading, isFetching } = useGetCategoriesQuery();
  const [toggleStatus] = useToggleCategoryStatusMutation();

  const handleToggleStatus = async (id: number, checked: boolean) => {
    try {
      await toggleStatus(id).unwrap();
      message.success(`Đã ${checked ? 'mở khóa' : 'khóa'} danh mục`);
    } catch {
      message.error('Có lỗi xảy ra khi đổi trạng thái');
    }
  };

  const columns: ColumnsType<CategoryDto> = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 80,
    },
    {
      title: 'Tên danh mục',
      dataIndex: 'name',
      key: 'name',
      sorter: (a, b) => a.name.localeCompare(b.name),
      render: (text) => <Text strong>{text}</Text>,
    },
    {
      title: 'Mô tả',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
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
      onFilter: (value, record) => record.isActive === value,
      render: (isActive: boolean, record) => (
        <ConfirmAction
          title={isActive ? 'Khóa danh mục này?' : 'Mở khóa danh mục này?'}
          description={`Danh mục "${record.name}"`}
          danger={isActive}
          disabled={!canEdit}
          onConfirm={() => handleToggleStatus(record.id, !isActive)}
        >
          <Switch
            checked={isActive}
            disabled={!canEdit}
            checkedChildren="Bật"
            unCheckedChildren="Tắt"
            aria-label={isActive ? 'Khóa danh mục' : 'Mở khóa danh mục'}
            title={isActive ? 'Khóa danh mục' : 'Mở khóa danh mục'}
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
    {
      title: 'Hành động',
      key: 'action',
      width: 100,
      render: (_, record) => (
        <Space size="middle">
          {canEdit && (
            <Button 
              type="text" 
              icon={<EditOutlined />} 
              onClick={() => onEdit(record)}
              aria-label="Chỉnh sửa"
              title="Chỉnh sửa"
            />
          )}
        </Space>
      ),
    },
  ];

  return (
    <Table
      columns={columns}
      dataSource={categories}
      rowKey="id"
      loading={isLoading || isFetching}
      pagination={{
        defaultPageSize: 10,
        showSizeChanger: true,
        showTotal: (total) => `Tổng cộng ${total} danh mục`,
      }}
      bordered
      size="middle"
      scroll={{ x: 'max-content' }}
    />
  );
};

export default CategoryList;
