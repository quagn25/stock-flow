import React, { useState } from 'react';
import { Drawer, Tabs, List, Button, Tag, Typography, Empty, message } from 'antd';
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  DollarCircleOutlined,
  ExclamationCircleOutlined,
  WarningOutlined,
  InboxOutlined,
  SendOutlined,
  SmileOutlined,
  CheckOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/vi';
import {
  useGetMyNotificationsQuery,
  useMarkAsReadMutation,
  useMarkAllAsReadMutation,
} from '../features/notifications/notificationApi';
import type { NotificationDto, NotificationType } from '../features/notifications/types';

dayjs.extend(relativeTime);

const { Text } = Typography;

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
}

const getNotificationIcon = (type: NotificationType | string | number) => {
  const t = String(type);
  switch (t) {
    case '1':
    case 'OrderConfirmed':
      return <CheckCircleOutlined style={{ color: '#52c41a', fontSize: 20 }} />;
    case '2':
    case 'OrderShipped':
      return <SendOutlined style={{ color: '#1677ff', fontSize: 20 }} />;
    case '3':
    case 'OrderCompleted':
      return <SmileOutlined style={{ color: '#52c41a', fontSize: 20 }} />;
    case '4':
    case 'OrderCancelled':
      return <CloseCircleOutlined style={{ color: '#ff4d4f', fontSize: 20 }} />;
    case '5':
    case 'PaymentPaid':
      return <DollarCircleOutlined style={{ color: '#52c41a', fontSize: 20 }} />;
    case '6':
    case 'PaymentFailed':
      return <ExclamationCircleOutlined style={{ color: '#ff4d4f', fontSize: 20 }} />;
    case '7':
    case 'LowStockAlert':
      return <WarningOutlined style={{ color: '#faad14', fontSize: 20 }} />;
    case '8':
    case 'PurchaseOrderReceived':
      return <InboxOutlined style={{ color: '#722ed1', fontSize: 20 }} />;
    default:
      return <CheckCircleOutlined style={{ color: '#1677ff', fontSize: 20 }} />;
  }
};

const getNotificationTagColor = (type: NotificationType | string | number) => {
  const t = String(type);
  switch (t) {
    case '1':
    case 'OrderConfirmed':
    case '3':
    case 'OrderCompleted':
    case '5':
    case 'PaymentPaid':
      return 'success';
    case '2':
    case 'OrderShipped':
    case '8':
    case 'PurchaseOrderReceived':
      return 'processing';
    case '7':
    case 'LowStockAlert':
      return 'warning';
    case '4':
    case 'OrderCancelled':
    case '6':
    case 'PaymentFailed':
      return 'error';
    default:
      return 'default';
  }
};

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({ open, onClose }) => {
  const [activeTab, setActiveTab] = useState<'all' | 'unread'>('all');
  const [page, setPage] = useState(1);
  const { isDark } = useTheme();
  const navigate = useNavigate();

  const isReadFilter = activeTab === 'unread' ? false : undefined;

  const { data, isLoading } = useGetMyNotificationsQuery(
    {
      pageNumber: page,
      pageSize: 20,
      isRead: isReadFilter,
    },
    { skip: !open }
  );

  const [markAsRead] = useMarkAsReadMutation();
  const [markAllAsRead, { isLoading: isMarkingAll }] = useMarkAllAsReadMutation();

  const isSafeInternalPath = (url: string): boolean => {
    const trimmed = url.trim();
    return trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('\\');
  };

  const handleItemClick = async (item: NotificationDto) => {
    if (!item.isRead) {
      try {
        await markAsRead(item.id).unwrap();
      } catch {
        message.error('Không thể đánh dấu thông báo đã đọc.');
      }
    }
    if (item.resourceUrl && isSafeInternalPath(item.resourceUrl)) {
      navigate(item.resourceUrl);
      onClose();
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllAsRead().unwrap();
    } catch {
      message.error('Không thể đánh dấu tất cả thông báo đã đọc.');
    }
  };

  return (
    <Drawer
      title="Thông báo"
      placement="right"
      styles={{ wrapper: { width: 'min(420px, 100vw)' } }}
      open={open}
      onClose={onClose}
      extra={
        <Button
          type="link"
          size="small"
          icon={<CheckOutlined />}
          onClick={handleMarkAllRead}
          loading={isMarkingAll}
        >
          Đọc tất cả
        </Button>
      }
    >
      <Tabs
        activeKey={activeTab}
        onChange={(k) => {
          setActiveTab(k as 'all' | 'unread');
          setPage(1);
        }}
        items={[
          { key: 'all', label: 'Tất cả' },
          { key: 'unread', label: 'Chưa đọc' },
        ]}
      />

      <List
        loading={isLoading}
        dataSource={data?.items || []}
        locale={{
          emptyText: <Empty description="Không có thông báo nào" image={Empty.PRESENTED_IMAGE_SIMPLE} />,
        }}
        pagination={
          (data?.totalPages || 0) > 1
            ? {
                current: page,
                pageSize: 20,
                total: data?.totalCount || 0,
                onChange: (newPage) => setPage(newPage),
                size: 'small',
                align: 'center',
              }
            : false
        }
        renderItem={(item) => (
          <List.Item
            key={item.id}
            role="button"
            tabIndex={0}
            onClick={() => handleItemClick(item)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleItemClick(item);
              }
            }}
            style={{
              padding: '12px 16px',
              cursor: 'pointer',
              borderRadius: 8,
              marginBottom: 8,
              backgroundColor: item.isRead
                ? (isDark ? '#111827' : '#ffffff')
                : (isDark ? '#172554' : '#f0f7ff'),
              border: item.isRead
                ? (isDark ? '1px solid #1f2937' : '1px solid #f0f0f0')
                : (isDark ? '1px solid #1d4ed8' : '1px solid #d6e4ff'),
              transition: 'background-color 0.2s',
            }}
          >
            <List.Item.Meta
              avatar={getNotificationIcon(item.type)}
              title={
                <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text strong={!item.isRead} style={{ fontSize: 14 }}>
                    {item.title}
                  </Text>
                  <Tag color={getNotificationTagColor(item.type)}>
                    {item.typeLabel}
                  </Tag>
                </div>
              }
              description={
                <div>
                  <div style={{ color: isDark ? '#cbd5e1' : '#595959', fontSize: 13, marginBottom: 4 }}>
                    {item.message}
                  </div>
                  <Text type="secondary" style={{ fontSize: 11 }}>
                    {dayjs(item.createdAt).locale('vi').fromNow()}
                  </Text>
                </div>
              }
            />
          </List.Item>
        )}
      />
    </Drawer>
  );
};

export default NotificationDrawer;
