import React from 'react';
import { Card, Button, Typography, Space, Tag, Popconfirm } from 'antd';
import { EditOutlined, DeleteOutlined, StarOutlined, StarFilled } from '@ant-design/icons';
import type { CustomerAddress } from '../types';

const { Text } = Typography;

interface AddressCardProps {
  address: CustomerAddress;
  onEdit: (address: CustomerAddress) => void;
  onDelete: (id: number) => void;
  onSetDefault: (id: number) => void;
  isDeleting: boolean;
  isSettingDefault: boolean;
}

const AddressCard: React.FC<AddressCardProps> = ({
  address,
  onEdit,
  onDelete,
  onSetDefault,
  isDeleting,
  isSettingDefault
}) => {
  return (
    <Card
      size="small"
      style={{ marginBottom: 16 }}
      actions={[
        <Button 
          type="text" 
          icon={<EditOutlined />} 
          onClick={() => onEdit(address)}
        >
          Sửa
        </Button>,
        <Popconfirm
          title="Xóa địa chỉ"
          description="Bạn có chắc chắn muốn xóa địa chỉ này không?"
          onConfirm={() => onDelete(address.id)}
          okText="Có"
          cancelText="Không"
        >
          <Button type="text" danger icon={<DeleteOutlined />} loading={isDeleting}>
            Xóa
          </Button>
        </Popconfirm>,
        address.isDefault ? (
          <Button type="text" icon={<StarFilled style={{ color: '#faad14' }} />} disabled>
            Mặc định
          </Button>
        ) : (
          <Button 
            type="text" 
            icon={<StarOutlined />} 
            onClick={() => onSetDefault(address.id)}
            loading={isSettingDefault}
          >
            Đặt mặc định
          </Button>
        )
      ]}
    >
      <div style={{ marginBottom: 8 }}>
        <Text strong style={{ fontSize: 16 }}>{address.recipientName}</Text>
        {address.isDefault && (
          <Tag color="orange" style={{ marginLeft: 8 }}>Mặc định</Tag>
        )}
      </div>
      <Space direction="vertical" size={2}>
        <Text type="secondary">SĐT: {address.phone}</Text>
        <Text>{address.addressLine}</Text>
        <Text>
          {[address.ward, address.district, address.province]
            .map((part) => part?.trim())
            .filter(Boolean)
            .join(', ')}
        </Text>
      </Space>
    </Card>
  );
};

export default AddressCard;
