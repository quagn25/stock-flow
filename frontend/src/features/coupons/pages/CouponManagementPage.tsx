import React, { useState } from 'react';
import {
  Card,
  Table,
  Button,
  Input,
  Select,
  Tag,
  Switch,
  Space,
  Popconfirm,
  Typography,
  message,
  Tooltip,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  PlusOutlined,
  SearchOutlined,
  GiftOutlined,
  EditOutlined,
  DeleteOutlined,
  CopyOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import type { CouponDto, DiscountType } from '../types';
import {
  useGetCouponsQuery,
  useToggleCouponStatusMutation,
  useDeleteCouponMutation,
} from '../couponApi';
import CouponFormModal from '../components/CouponFormModal';

const { Title, Text } = Typography;

export const CouponManagementPage: React.FC = () => {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [discountTypeFilter, setDiscountTypeFilter] = useState<DiscountType | undefined>(undefined);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [couponToEdit, setCouponToEdit] = useState<CouponDto | null>(null);

  const { data, isLoading } = useGetCouponsQuery({
    pageNumber: page,
    pageSize,
    search: search || undefined,
    discountType: discountTypeFilter,
    statusFilter: statusFilter !== 'all' ? (statusFilter as 'active' | 'inactive' | 'expired') : undefined,
  });

  const [toggleStatus, { isLoading: isToggling }] = useToggleCouponStatusMutation();
  const [deleteCoupon, { isLoading: isDeleting }] = useDeleteCouponMutation();

  const handleToggleStatus = async (coupon: CouponDto) => {
    try {
      const res = await toggleStatus(coupon.id).unwrap();
      message.success(
        res.isActive
          ? `Đã kích hoạt mã ${coupon.code}`
          : `Đã tạm dừng mã ${coupon.code}`
      );
    } catch {
      message.error('Không thể đổi trạng thái mã giảm giá.');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteCoupon(id).unwrap();
      message.success('Đã xóa mã giảm giá thành công!');
    } catch {
      message.error('Không thể xóa mã giảm giá.');
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    message.success(`Đã sao chép: ${text}`);
  };

  const columns: ColumnsType<CouponDto> = [
    {
      title: 'Mã Voucher',
      dataIndex: 'code',
      key: 'code',
      width: 170,
      render: (code: string) => (
        <Space>
          <Tag color="green" style={{ fontSize: '13px', fontWeight: 600, padding: '2px 8px' }}>
            {code}
          </Tag>
          <Tooltip title="Sao chép mã">
            <Button
              type="text"
              size="small"
              icon={<CopyOutlined />}
              onClick={() => copyToClipboard(code)}
            />
          </Tooltip>
        </Space>
      ),
    },
    {
      title: 'Mức giảm',
      key: 'discount',
      width: 150,
      render: (_, record) => {
        const dt = record.discountType as unknown;
        const isPercentage = dt === 1 || dt === 'Percentage' || dt === '1';
        if (isPercentage) {
          return (
            <div>
              <Tag color="cyan" style={{ fontWeight: 600 }}>
                Giảm {record.discountValue}%
              </Tag>
              {record.maxDiscountAmount && (
                <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                  Tối đa: {record.maxDiscountAmount.toLocaleString('vi-VN')} ₫
                </div>
              )}
            </div>
          );
        }
        return (
          <Tag color="gold" style={{ fontWeight: 600 }}>
            Giảm {record.discountValue.toLocaleString('vi-VN')} ₫
          </Tag>
        );
      },
    },
    {
      title: 'Điều kiện & Mô tả',
      key: 'conditions',
      render: (_, record) => (
        <div>
          <div style={{ fontWeight: 500, fontSize: '13px' }}>
            {record.description || 'Ưu đãi chung cho toàn bộ đơn hàng'}
          </div>
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px' }}>
            Đơn tối thiểu:{' '}
            {record.minOrderAmount && record.minOrderAmount > 0
              ? `${record.minOrderAmount.toLocaleString('vi-VN')} ₫`
              : 'Không yêu cầu'}
          </div>
        </div>
      ),
    },
    {
      title: 'Đã dùng / Giới hạn',
      key: 'usage',
      width: 160,
      render: (_, record) => {
        const isExhausted = record.usageLimit && record.timesUsed >= record.usageLimit;
        return (
          <div>
            <Space>
              <Text strong>{record.timesUsed}</Text>
              <Text type="secondary">/</Text>
              <Text type="secondary">{record.usageLimit ?? '∞'}</Text>
              {isExhausted && <Tag color="volcano">Hết lượt</Tag>}
            </Space>
          </div>
        );
      },
    },
    {
      title: 'Thời hạn',
      key: 'validity',
      width: 180,
      render: (_, record) => {
        const isExpired = record.endDate && dayjs().isAfter(dayjs(record.endDate));
        return (
          <div style={{ fontSize: '12px' }}>
            <div>
              Từ: {record.startDate ? dayjs(record.startDate).format('DD/MM/YYYY') : 'Vô thời hạn'}
            </div>
            <div>
              Đến: {record.endDate ? dayjs(record.endDate).format('DD/MM/YYYY') : 'Vô thời hạn'}
            </div>
            {isExpired && (
              <Tag color="red" style={{ marginTop: '2px' }}>
                Đã hết hạn
              </Tag>
            )}
          </div>
        );
      },
    },
    {
      title: 'Trạng thái',
      key: 'status',
      width: 130,
      render: (_, record) => (
        <Switch
          checked={record.isActive}
          disabled={isToggling}
          onChange={() => handleToggleStatus(record)}
          checkedChildren="Bật"
          unCheckedChildren="Tắt"
        />
      ),
    },
    {
      title: 'Hành động',
      key: 'action',
      width: 120,
      render: (_, record) => (
        <Space orientation="horizontal" size="small">
          <Button
            type="text"
            icon={<EditOutlined style={{ color: '#1677ff' }} />}
            onClick={() => {
              setCouponToEdit(record);
              setModalOpen(true);
            }}
          />
          <Popconfirm
            title="Xác nhận xóa mã giảm giá?"
            description="Nếu mã này đã từng được sử dụng, hệ thống sẽ tự động tắt kích hoạt để bảo tồn lịch sử đơn hàng."
            okText="Xóa"
            cancelText="Hủy"
            okButtonProps={{ danger: true, loading: isDeleting }}
            onConfirm={() => handleDelete(record.id)}
          >
            <Button type="text" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: 16,
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <Title level={4} style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <GiftOutlined style={{ color: '#0D9468' }} />
            Quản lý Khuyến mãi & Voucher
          </Title>
          <Text type="secondary" style={{ fontSize: '13px' }}>
            Thiết lập các mã chiết khấu %, giảm tiền mặt, điều kiện đơn tối thiểu và giới hạn số lượt dùng.
          </Text>
        </div>

        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            setCouponToEdit(null);
            setModalOpen(true);
          }}
          style={{ backgroundColor: '#0D9468', borderRadius: '8px', height: '38px', fontWeight: 600 }}
        >
          Tạo Voucher Mới
        </Button>
      </div>

      {/* Bộ lọc */}
      <Card size="small" style={{ marginBottom: 16, borderRadius: '10px' }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <Input
            placeholder="Tìm theo mã hoặc mô tả..."
            prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            style={{ width: '100%', maxWidth: 260 }}
            allowClear
          />

          <Select
            placeholder="Loại chiết khấu"
            value={discountTypeFilter}
            onChange={(val) => {
              setDiscountTypeFilter(val);
              setPage(1);
            }}
            style={{ width: 170 }}
            allowClear
          >
            <Select.Option value={1}>Giảm theo phần trăm (%)</Select.Option>
            <Select.Option value={2}>Giảm theo số tiền (₫)</Select.Option>
          </Select>

          <Select
            placeholder="Trạng thái"
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
            style={{ width: 160 }}
          >
            <Select.Option value="all">Tất cả trạng thái</Select.Option>
            <Select.Option value="active">Đang có hiệu lực</Select.Option>
            <Select.Option value="expired">Đã hết hạn</Select.Option>
            <Select.Option value="exhausted">Đã hết lượt dùng</Select.Option>
            <Select.Option value="inactive">Đang tạm dừng</Select.Option>
          </Select>
        </div>
      </Card>

      {/* Bảng dữ liệu */}
      <Card style={{ borderRadius: '10px' }} bodyStyle={{ padding: 0 }}>
        <Table<CouponDto>
          rowKey="id"
          columns={columns}
          dataSource={data?.items || []}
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
            showTotal: (total) => `Tổng số ${total} mã giảm giá`,
          }}
        />
      </Card>

      {/* Form tạo/sửa Coupon */}
      <CouponFormModal
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          setCouponToEdit(null);
        }}
        couponToEdit={couponToEdit}
      />
    </div>
  );
};

export default CouponManagementPage;
