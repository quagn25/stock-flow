import React, { useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Empty,
  Input,
  Select,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import type { SorterResult } from 'antd/es/table/interface';
import {
  EditOutlined,
  EyeOutlined,
  IdcardOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { useDocumentTitle } from '../../../../hooks/useDocumentTitle';
import { useGetAdminUsersQuery } from '../adminUsersApi';
import type {
  AdminUserListItem,
  AdminUserListQuery,
  AdminUserRole,
  AdminUserSortBy,
  SortDirection,
} from '../types';
import UserDetailDrawer from '../components/UserDetailDrawer';
import EditUserProfileModal from '../components/EditUserProfileModal';

const { Title, Text } = Typography;
const { Search } = Input;

const ROLE_OPTIONS: { label: string; value: AdminUserRole | 'all' }[] = [
  { label: 'Tất cả vai trò', value: 'all' },
  { label: 'Admin', value: 'Admin' },
  { label: 'Staff', value: 'Staff' },
  { label: 'Customer', value: 'Customer' },
];

const STATUS_OPTIONS: { label: string; value: 'all' | 'active' | 'inactive' }[] = [
  { label: 'Tất cả trạng thái', value: 'all' },
  { label: 'Đang hoạt động', value: 'active' },
  { label: 'Ngừng hoạt động', value: 'inactive' },
];

const SORT_BY_OPTIONS: { label: string; value: AdminUserSortBy }[] = [
  { label: 'Ngày tạo', value: 'createdAt' },
  { label: 'Họ tên', value: 'fullName' },
];

const SORT_DIRECTION_OPTIONS: { label: string; value: SortDirection }[] = [
  { label: 'Giảm dần', value: 'desc' },
  { label: 'Tăng dần', value: 'asc' },
];

const getRoleColor = (role: string): string => {
  switch (role) {
    case 'Admin':
      return 'gold';
    case 'Staff':
      return 'blue';
    case 'Customer':
      return 'green';
    default:
      return 'default';
  }
};

const shortenId = (id: string): string => {
  if (id.length <= 12) return id;
  return `${id.slice(0, 8)}...`;
};

export const UserManagementPage: React.FC = () => {
  useDocumentTitle('Người dùng');

  const [query, setQuery] = useState<AdminUserListQuery>({
    page: 1,
    pageSize: 20,
    sortBy: 'createdAt',
    sortDirection: 'desc',
  });
  const [searchInput, setSearchInput] = useState('');

  const [detailUserId, setDetailUserId] = useState<string | null>(null);
  const [editUserId, setEditUserId] = useState<string | null>(null);

  const { data, isLoading, isFetching, isError, refetch } =
    useGetAdminUsersQuery(query);

  const handleSearch = (value: string) => {
    const trimmed = value.trim();
    setSearchInput(value);
    setQuery((prev) => ({
      ...prev,
      search: trimmed || undefined,
      page: 1,
    }));
  };

  const handleRoleChange = (value: AdminUserRole | 'all') => {
    setQuery((prev) => ({
      ...prev,
      role: value === 'all' ? undefined : value,
      page: 1,
    }));
  };

  const handleStatusChange = (value: 'all' | 'active' | 'inactive') => {
    setQuery((prev) => ({
      ...prev,
      isActive: value === 'all' ? undefined : value === 'active',
      page: 1,
    }));
  };

  const handleSortByChange = (value: AdminUserSortBy) => {
    setQuery((prev) => ({
      ...prev,
      sortBy: value,
      page: 1,
    }));
  };

  const handleSortDirectionChange = (value: SortDirection) => {
    setQuery((prev) => ({
      ...prev,
      sortDirection: value,
      page: 1,
    }));
  };

  const handleTableChange = (
    pagination: TablePaginationConfig,
    _filters: Record<string, unknown>,
    sorter: SorterResult<AdminUserListItem> | SorterResult<AdminUserListItem>[]
  ) => {
    const activeSorter = Array.isArray(sorter) ? sorter[0] : sorter;
    let nextSortBy = query.sortBy;
    let nextSortDirection = query.sortDirection;
    let sortChanged = false;

    if (
      activeSorter &&
      (activeSorter.columnKey === 'createdAt' ||
        activeSorter.columnKey === 'fullName') &&
      activeSorter.order
    ) {
      const mappedBy: AdminUserSortBy = activeSorter.columnKey;
      const mappedDir: SortDirection =
        activeSorter.order === 'ascend' ? 'asc' : 'desc';
      if (mappedBy !== query.sortBy || mappedDir !== query.sortDirection) {
        nextSortBy = mappedBy;
        nextSortDirection = mappedDir;
        sortChanged = true;
      }
    }

    setQuery((prev) => ({
      ...prev,
      sortBy: nextSortBy,
      sortDirection: nextSortDirection,
      page: sortChanged ? 1 : pagination.current ?? 1,
      pageSize: pagination.pageSize ?? prev.pageSize ?? 20,
    }));
  };

  const statusSelectValue: 'all' | 'active' | 'inactive' =
    query.isActive === undefined
      ? 'all'
      : query.isActive
      ? 'active'
      : 'inactive';

  const columns: ColumnsType<AdminUserListItem> = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 145,
      render: (id: string) => (
        <Tooltip title={id}>
          <Text
            code
            copyable={{ text: id, tooltips: ['Sao chép ID', 'Đã sao chép'] }}
          >
            {shortenId(id)}
          </Text>
        </Tooltip>
      ),
    },
    {
      title: 'Họ tên',
      dataIndex: 'fullName',
      key: 'fullName',
      sorter: true,
      sortOrder:
        query.sortBy === 'fullName'
          ? query.sortDirection === 'asc'
            ? 'ascend'
            : 'descend'
          : null,
      render: (fullName: string) => <Text strong>{fullName}</Text>,
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
    },
    {
      title: 'Vai trò',
      dataIndex: 'role',
      key: 'role',
      width: 120,
      render: (role: string) => <Tag color={getRoleColor(role)}>{role}</Tag>,
    },
    {
      title: 'Trạng thái',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 195,
      render: (isActive: boolean, record: AdminUserListItem) => (
        <Space size={[4, 4]} wrap>
          <Tag color={isActive ? 'success' : 'default'}>
            {isActive ? 'Đang hoạt động' : 'Ngừng hoạt động'}
          </Tag>
          {record.isLockedOut ? <Tag color="error">Đang khóa tạm thời</Tag> : null}
        </Space>
      ),
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 140,
      sorter: true,
      sortOrder:
        query.sortBy === 'createdAt'
          ? query.sortDirection === 'asc'
            ? 'ascend'
            : 'descend'
          : null,
      render: (date: string) => new Date(date).toLocaleDateString('vi-VN'),
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 210,
      render: (_: unknown, record: AdminUserListItem) => (
        <Space size="small" wrap>
          <Button
            size="small"
            icon={<EyeOutlined />}
            onClick={() => setDetailUserId(record.id)}
          >
            Chi tiết
          </Button>
          <Button
            type="primary"
            size="small"
            icon={<EditOutlined />}
            onClick={() => setEditUserId(record.id)}
          >
            Chỉnh sửa
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div
        style={{
          marginBottom: 20,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <div>
          <Title
            level={3}
            style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}
          >
            <IdcardOutlined style={{ color: '#10b981' }} />
            Danh bạ người dùng
          </Title>
          <Text type="secondary" style={{ fontSize: 14 }}>
            Tra cứu toàn bộ tài khoản Admin, Staff, Customer và chỉnh sửa thông tin hồ sơ
          </Text>
        </div>

        <Space>
          <Text type="secondary">
            Tổng cộng: <strong>{data?.totalCount ?? 0}</strong> người dùng
          </Text>
          <Tooltip title="Làm mới danh sách">
            <Button
              icon={<ReloadOutlined spin={isFetching} />}
              onClick={() => refetch()}
              aria-label="Làm mới danh sách người dùng"
            />
          </Tooltip>
        </Space>
      </div>

      <Card style={{ borderRadius: 12 }}>
        <div
          style={{
            marginBottom: 16,
            display: 'flex',
            flexWrap: 'wrap',
            gap: 12,
            alignItems: 'center',
          }}
        >
          <Search
            placeholder="Tìm theo họ tên, email..."
            allowClear
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onSearch={handleSearch}
            style={{ width: 280, maxWidth: '100%' }}
            aria-label="Tìm kiếm người dùng"
          />

          <Select
            aria-label="Lọc theo vai trò"
            value={query.role ?? 'all'}
            options={ROLE_OPTIONS}
            onChange={handleRoleChange}
            style={{ width: 160 }}
          />

          <Select
            aria-label="Lọc theo trạng thái"
            value={statusSelectValue}
            options={STATUS_OPTIONS}
            onChange={handleStatusChange}
            style={{ width: 180 }}
          />

          <Select
            aria-label="Sắp xếp theo"
            value={query.sortBy ?? 'createdAt'}
            options={SORT_BY_OPTIONS}
            onChange={handleSortByChange}
            style={{ width: 135 }}
          />

          <Select
            aria-label="Thứ tự sắp xếp"
            value={query.sortDirection ?? 'desc'}
            options={SORT_DIRECTION_OPTIONS}
            onChange={handleSortDirectionChange}
            style={{ width: 125 }}
          />
        </div>

        {isError ? (
          <Alert
            type="error"
            showIcon
            title="Không thể tải danh sách người dùng"
            description="Đã xảy ra lỗi khi gọi API. Vui lòng thử lại."
            style={{ marginBottom: 16 }}
            action={
              <Button
                size="small"
                icon={<ReloadOutlined />}
                onClick={() => refetch()}
              >
                Thử lại
              </Button>
            }
          />
        ) : null}

        <Table<AdminUserListItem>
          rowKey="id"
          columns={columns}
          dataSource={data?.items ?? []}
          loading={isLoading || isFetching}
          onChange={handleTableChange}
          scroll={{ x: 'max-content' }}
          pagination={{
            current: data?.page ?? query.page ?? 1,
            pageSize: data?.pageSize ?? query.pageSize ?? 20,
            total: data?.totalCount ?? 0,
            showSizeChanger: true,
            pageSizeOptions: [10, 20, 50, 100],
            showTotal: (total) => `${total} người dùng`,
          }}
          locale={{
            emptyText: (
              <Empty
                description="Không tìm thấy người dùng nào"
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              />
            ),
          }}
        />
      </Card>

      <UserDetailDrawer
        open={Boolean(detailUserId)}
        userId={detailUserId}
        onClose={() => setDetailUserId(null)}
        onEdit={(id) => setEditUserId(id)}
      />

      <EditUserProfileModal
        open={Boolean(editUserId)}
        userId={editUserId}
        onClose={() => setEditUserId(null)}
      />
    </div>
  );
};

export default UserManagementPage;
