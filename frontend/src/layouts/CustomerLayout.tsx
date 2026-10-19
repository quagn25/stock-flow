import React from 'react';
import { Layout, Menu, Button } from 'antd';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { logout } from '../features/auth/authSlice';
import { useLogoutMutation } from '../features/auth/authApi';
import NotificationBell from '../components/NotificationBell';

const { Header, Content, Footer } = Layout;

const CustomerLayout: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user, refreshToken } = useAppSelector((state) => state.auth);
  const [logoutApi] = useLogoutMutation();

  const handleLogout = async () => {
    try {
      await logoutApi({ refreshToken }).unwrap();
    } catch {
      // Ignore network errors during logout
    } finally {
      dispatch(logout());
      navigate('/login');
    }
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ display: 'flex', alignItems: 'center', background: '#fff', borderBottom: '1px solid #f0f0f0' }}>
        <div style={{ color: '#0D9468', fontSize: 20, fontWeight: 'bold', marginRight: 48 }}>
          StockFlow Store
        </div>
        <Menu mode="horizontal" defaultSelectedKeys={['1']} style={{ flex: 1, borderBottom: 'none' }}>
          <Menu.Item key="1"><Link to="/">Home</Link></Menu.Item>
          <Menu.Item key="2"><Link to="/products">Products</Link></Menu.Item>
          <Menu.Item key="3"><Link to="/orders">My Orders</Link></Menu.Item>
          <Menu.Item key="4"><Link to="/profile">Profile</Link></Menu.Item>
          <Menu.Item key="5"><Link to="/addresses">Address Book</Link></Menu.Item>
        </Menu>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <NotificationBell />
          <span style={{ marginRight: 16 }}>Hello, {user?.fullName}</span>
          <Button onClick={handleLogout}>Logout</Button>
        </div>
      </Header>
      <Content style={{ padding: '24px 48px', background: '#f5f5f5' }}>
        <div style={{ background: '#fff', padding: 24, minHeight: 380 }}>
          <Outlet />
        </div>
      </Content>
      <Footer style={{ textAlign: 'center' }}>StockFlow ©{new Date().getFullYear()}</Footer>
    </Layout>
  );
};

export default CustomerLayout;
