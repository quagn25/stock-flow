import React, { useState } from 'react';
import { Badge } from 'antd';
import { BellOutlined } from '@ant-design/icons';
import { useGetUnreadCountQuery } from '../features/notifications/notificationApi';
import NotificationDrawer from './NotificationDrawer';

export const NotificationBell: React.FC = () => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { data } = useGetUnreadCountQuery(undefined, {
    pollingInterval: 30_000,
  });

  const unreadCount = data?.unreadCount || 0;

  return (
    <>
      <span
        onClick={() => setDrawerOpen(true)}
        style={{
          cursor: 'pointer',
          padding: '4px 8px',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: 16,
        }}
        title="Thông báo"
      >
        <Badge count={unreadCount} size="small" overflowCount={99}>
          <BellOutlined style={{ fontSize: 20, color: '#595959' }} />
        </Badge>
      </span>

      <NotificationDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
};

export default NotificationBell;
