import React from 'react';
import { Card, Descriptions, Skeleton, Tag, Button } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useGetCustomerByIdQuery } from '../customerAdminApi';

interface CustomerDetailProps {
  id: number;
}

const CustomerDetail: React.FC<CustomerDetailProps> = ({ id }) => {
  const navigate = useNavigate();
  const { data: customer, isLoading } = useGetCustomerByIdQuery(id);

  if (isLoading) {
    return <Skeleton active />;
  }

  if (!customer) {
    return <div>Không tìm thấy khách hàng.</div>;
  }

  return (
    <Card 
      title={
        <div>
          <Button 
            type="text" 
            icon={<ArrowLeftOutlined />} 
            onClick={() => navigate('/admin/customers')}
            style={{ marginRight: 16 }}
          />
          Chi tiết khách hàng: {customer.customerCode}
        </div>
      }
    >
      <Descriptions bordered column={2}>
        <Descriptions.Item label="Mã KH"><strong>{customer.customerCode}</strong></Descriptions.Item>
        <Descriptions.Item label="Họ và tên">{customer.fullName}</Descriptions.Item>
        <Descriptions.Item label="Email">{customer.email}</Descriptions.Item>
        <Descriptions.Item label="Số điện thoại">{customer.phoneNumber}</Descriptions.Item>
        <Descriptions.Item label="Tổng đơn hàng">
          <Tag color="blue">{customer.totalOrders} đơn</Tag>
        </Descriptions.Item>
        <Descriptions.Item label="Ngày tham gia">
          {new Date(customer.createdAt).toLocaleString('vi-VN')}
        </Descriptions.Item>
      </Descriptions>
    </Card>
  );
};

export default CustomerDetail;
