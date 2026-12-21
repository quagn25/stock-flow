import React, { useState } from 'react';
import { Badge, Tooltip } from 'antd';
import { BellOutlined } from '@ant-design/icons';
import { useGetUnreadCountQuery } from '../features/notifications/notificationApi';
import NotificationDrawer from './NotificationDrawer';
import { useAppSelector } from '../store/hooks';
import { useTheme } from '../context/ThemeContext';
import { useNavigate, useLocation } from 'react-router-dom';

export const NotificationBell: React.FC = () => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const { data } = useGetUnreadCountQuery(undefined, {
    skip: !isAuthenticated,
    pollingInterval: isAuthenticated ? 30_000 : 0,
  });

  const unreadCount = isAuthenticated ? data?.unreadCount || 0 : 0;

  const handleClick = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    setDrawerOpen(true);
  };

  return (
    <>
      <Tooltip title={isAuthenticated ? 'Thông báo' : 'Đăng nhập để xem thông báo'}>
        <button
          type="button"
          aria-label={isAuthenticated ? 'Thông báo' : 'Đăng nhập để xem thông báo'}
          onClick={handleClick}
          style={{
            cursor: 'pointer',
            padding: '4px 8px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 16,
            background: 'transparent',
            border: 'none',
          }}
        >
          <Badge count={unreadCount} size="small" overflowCount={99}>
            <BellOutlined style={{ fontSize: 20, color: isDark ? '#cbd5e1' : '#595959' }} />
          </Badge>
        </button>
      </Tooltip>

      {isAuthenticated && <NotificationDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />}
    </>
  );
};

export default NotificationBell;
