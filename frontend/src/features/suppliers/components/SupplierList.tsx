import React, { useState } from 'react';
import { Table, Tag, Button, Space, Input, Select, message } from 'antd';
import { EditOutlined, StopOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { ConfirmAction } from '../../../components/common';
import { 
  useGetSuppliersQuery, 
  useActivateSupplierMutation, 
  useDeactivateSupplierMutation 
} from '../supplierApi';
import type { SupplierDto } from '../types';

const { Search } = Input;
const { Option } = Select;

interface SupplierListProps {
  onEdit: (supplier: SupplierDto) => void;
  canEdit?: boolean;
}

const SupplierList: React.FC<SupplierListProps> = ({ onEdit, canEdit = true }) => {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isActive, setIsActive] = useState<boolean | undefined>(undefined);

  const { data: suppliers, isLoading, isFetching } = useGetSuppliersQuery({ searchTerm, isActive });
  const [activateSupplier] = useActivateSupplierMutation();
  const [deactivateSupplier] = useDeactivateSupplierMutation();

  const handleToggleStatus = async (supplier: SupplierDto) => {
    try {
      if (supplier.isActive) {
        await deactivateSupplier(supplier.id).unwrap();
        message.success('Đã vô hiệu hóa nhà cung cấp.');
      } else {
        await activateSupplier(supplier.id).unwrap();
        message.success('Đã kích hoạt nhà cung cấp.');
      }
    } catch {
      message.error('Lỗi khi thay đổi trạng thái nhà cung cấp.');
    }
  };

  const columns = [
    {
      title: 'Tên Nhà cung cấp',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Người liên hệ',
      dataIndex: 'contactName',
      key: 'contactName',
    },
    {
      title: 'Điện thoại',
      dataIndex: 'phone',
      key: 'phone',
    },
    {
      title: 'Trạng thái',
      dataIndex: 'isActive',
      key: 'isActive',
      render: (isActive: boolean) => (
        <Tag color={isActive ? 'success' : 'default'}>
          {isActive ? 'Hoạt động' : 'Vô hiệu hóa'}
        </Tag>
      ),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_text: unknown, record: SupplierDto) => (
        <Space size="middle">
          {canEdit && (
            <Button 
              type="text" 
              icon={<EditOutlined />} 
              onClick={() => onEdit(record)}
            >
              Sửa
            </Button>
          )}
          {canEdit && (
            <ConfirmAction
              title={record.isActive ? 'Ngừng hoạt động nhà cung cấp?' : 'Kích hoạt lại nhà cung cấp?'}
              description={`Nhà cung cấp: ${record.name}`}
              danger={record.isActive}
              onConfirm={() => handleToggleStatus(record)}
            >
              <Button
                type="text"
                danger={record.isActive}
                icon={record.isActive ? <StopOutlined /> : <CheckCircleOutlined />}
              >
                {record.isActive ? 'Ngừng HĐ' : 'Kích hoạt'}
              </Button>
            </ConfirmAction>
          )}
        </Space>
      ),
    },
  ];

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="large">
      <Space wrap>
        <Search
          placeholder="Tìm kiếm nhà cung cấp..."
          onSearch={(value) => setSearchTerm(value)}
          enterButton
          style={{ width: '100%', maxWidth: 300 }}
          allowClear
        />
        <Select
          placeholder="Lọc trạng thái"
          style={{ width: 150 }}
          allowClear
          onChange={(value) => setIsActive(value)}
        >
          <Option value={true}>Hoạt động</Option>
          <Option value={false}>Ngừng hoạt động</Option>
        </Select>
      </Space>

      <Table
        columns={columns}
        dataSource={suppliers}
        rowKey="id"
        loading={isLoading || isFetching}
        pagination={{ pageSize: 10 }}
        scroll={{ x: 'max-content' }}
      />
    </Space>
  );
};

export default SupplierList;
