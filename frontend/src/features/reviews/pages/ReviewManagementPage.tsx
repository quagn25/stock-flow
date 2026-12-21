import React, { useState } from 'react';
import {
  Card,
  Table,
  Tag,
  Rate,
  Button,
  Space,
  Tabs,
  Popconfirm,
  Select,
  Typography,
  message,
} from 'antd';
import {
  CheckOutlined,
  CloseOutlined,
  DeleteOutlined,
  StarFilled,
  SafetyCertificateFilled,
} from '@ant-design/icons';
import {
  useGetAdminReviewsQuery,
  useUpdateReviewStatusMutation,
  useDeleteReviewMutation,
} from '../reviewApi';
import type { ReviewStatus, ProductReviewDto } from '../types';

const { Title, Text } = Typography;
const { Option } = Select;

export const ReviewManagementPage: React.FC = () => {
  const [selectedStatus, setSelectedStatus] = useState<ReviewStatus | undefined>(undefined);
  const [selectedRating, setSelectedRating] = useState<number | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data, isLoading } = useGetAdminReviewsQuery({
    status: selectedStatus,
    rating: selectedRating,
    pageNumber: page,
    pageSize,
  });

  const [updateStatus, { isLoading: isUpdating }] = useUpdateReviewStatusMutation();
  const [deleteReview, { isLoading: isDeleting }] = useDeleteReviewMutation();

  const handleStatusChange = async (id: number, newStatus: ReviewStatus) => {
    try {
      await updateStatus({ id, status: newStatus }).unwrap();
      message.success('Cập nhật trạng thái đánh giá thành công!');
    } catch {
      message.error('Không thể cập nhật trạng thái. Vui lòng thử lại sau.');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteReview(id).unwrap();
      message.success('Đã xóa đánh giá thành công!');
    } catch {
      message.error('Không thể xóa đánh giá.');
    }
  };

  const getStatusTag = (status: ReviewStatus | string) => {
    const s = String(status).toLowerCase();
    if (s === '2' || s === 'approved') {
      return <Tag color="success">Đã duyệt</Tag>;
    }
    if (s === '1' || s === 'pending') {
      return <Tag color="warning">Chờ duyệt</Tag>;
    }
    if (s === '3' || s === 'rejected') {
      return <Tag color="error">Đã ẩn / Từ chối</Tag>;
    }
    return <Tag>Không xác định</Tag>;
  };

  const columns = [
    {
      title: 'Mã',
      dataIndex: 'id',
      key: 'id',
      width: 65,
    },
    {
      title: 'Sản phẩm',
      dataIndex: 'productName',
      key: 'productName',
      width: 180,
      render: (name: string) => <Text strong>{name}</Text>,
    },
    {
      title: 'Khách hàng',
      dataIndex: 'customerName',
      key: 'customerName',
      width: 160,
      render: (name: string, record: ProductReviewDto) => (
        <div>
          <div>{name}</div>
          {record.isVerifiedPurchase && (
            <Tag
              icon={<SafetyCertificateFilled />}
              color="blue"
              style={{ fontSize: 11, marginTop: 4, borderRadius: 10 }}
            >
              Đã mua hàng
            </Tag>
          )}
        </div>
      ),
    },
    {
      title: 'Đánh giá',
      dataIndex: 'rating',
      key: 'rating',
      width: 130,
      render: (rating: number) => (
        <Rate disabled value={rating} style={{ fontSize: 13, color: '#f59e0b' }} />
      ),
    },
    {
      title: 'Nội dung nhận xét',
      dataIndex: 'comment',
      key: 'comment',
      render: (comment: string) => (
        <span style={{ fontSize: 13, lineHeight: 1.5 }}>{comment}</span>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      width: 110,
      render: (status: ReviewStatus) => getStatusTag(status),
    },
    {
      title: 'Ngày gửi',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 110,
      render: (date: string) => new Date(date).toLocaleDateString('vi-VN'),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 160,
      render: (_: unknown, record: ProductReviewDto) => (
        <Space size="small">
          {record.status !== 2 && (record.status as unknown) !== 'Approved' && (
            <Button
              type="text"
              size="small"
              icon={<CheckOutlined style={{ color: '#52c41a' }} />}
              onClick={() => handleStatusChange(record.id, 2)}
              title="Duyệt hiển thị"
              loading={isUpdating}
            >
              Duyệt
            </Button>
          )}

          {record.status !== 3 && (record.status as unknown) !== 'Rejected' && (
            <Button
              type="text"
              size="small"
              danger
              icon={<CloseOutlined />}
              onClick={() => handleStatusChange(record.id, 3)}
              title="Ẩn đánh giá"
              loading={isUpdating}
            >
              Ẩn
            </Button>
          )}

          <Popconfirm
            title="Xóa đánh giá này?"
            description="Bạn có chắc chắn muốn xóa vĩnh viễn đánh giá này không?"
            onConfirm={() => handleDelete(record.id)}
            okText="Xóa"
            cancelText="Hủy"
            okButtonProps={{ danger: true }}
          >
            <Button
              type="text"
              size="small"
              danger
              icon={<DeleteOutlined />}
              title="Xóa"
              loading={isDeleting}
            />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const tabItems = [
    { key: 'all', label: 'Tất cả đánh giá' },
    { key: '2', label: 'Đã duyệt' },
    { key: '1', label: 'Chờ duyệt' },
    { key: '3', label: 'Đã ẩn / Từ chối' },
  ];

  const handleTabChange = (key: string) => {
    setPage(1);
    if (key === 'all') {
      setSelectedStatus(undefined);
    } else {
      setSelectedStatus(Number(key) as ReviewStatus);
    }
  };

  return (
    <div>
      <Card
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <StarFilled style={{ color: '#f59e0b', fontSize: 20 }} />
            <Title level={4} style={{ margin: 0 }}>
              Quản lý Đánh giá & Bình luận (Product Reviews)
            </Title>
          </div>
        }
        extra={
          <Space>
            <Select
              placeholder="Lọc theo số sao"
              allowClear
              style={{ width: 150 }}
              value={selectedRating}
              onChange={(val) => {
                setSelectedRating(val);
                setPage(1);
              }}
            >
              <Option value={5}>5 Sao (Xuất sắc)</Option>
              <Option value={4}>4 Sao (Hài lòng)</Option>
              <Option value={3}>3 Sao (Bình thường)</Option>
              <Option value={2}>2 Sao (Tạm ổn)</Option>
              <Option value={1}>1 Sao (Kém)</Option>
            </Select>
          </Space>
        }
      >
        <Tabs
          defaultActiveKey="all"
          items={tabItems}
          onChange={handleTabChange}
          style={{ marginBottom: 16 }}
        />

        <Table
          columns={columns}
          dataSource={data?.items || []}
          rowKey="id"
          loading={isLoading}
          scroll={{ x: 'max-content' }}
          pagination={{
            current: page,
            pageSize,
            total: data?.totalCount || 0,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50'],
            onChange: (p, ps) => {
              setPage(p);
              setPageSize(ps);
            },
            showTotal: (total) => `Tổng cộng ${total} đánh giá`,
          }}
        />
      </Card>
    </div>
  );
};

export default ReviewManagementPage;
