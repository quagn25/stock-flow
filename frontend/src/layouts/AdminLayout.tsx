import React from 'react';
import { Layout, Menu, Button } from 'antd';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { logout } from '../features/auth/authSlice';
import { useLogoutMutation } from '../features/auth/authApi';
import NotificationBell from '../components/NotificationBell';

const { Header, Sider, Content } = Layout;

const AdminLayout: React.FC = () => {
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
      <Sider theme="dark">
        <div style={{ height: 64, margin: 16, color: 'white', fontSize: 18, fontWeight: 'bold' }}>
          StockFlow Admin
        </div>
        <Menu theme="dark" mode="inline" defaultSelectedKeys={['1']}>
          <Menu.Item key="1"><Link to="/admin">Dashboard</Link></Menu.Item>
          <Menu.Item key="categories"><Link to="/admin/categories">Categories</Link></Menu.Item>
          <Menu.Item key="products"><Link to="/admin/products">Products</Link></Menu.Item>
          <Menu.Item key="suppliers"><Link to="/admin/suppliers">Suppliers</Link></Menu.Item>
          <Menu.Item key="purchase-orders"><Link to="/admin/purchase-orders">Purchase Orders</Link></Menu.Item>
          <Menu.Item key="orders"><Link to="/admin/orders">Orders</Link></Menu.Item>
          <Menu.Item key="payments"><Link to="/admin/payments">Payments</Link></Menu.Item>
          <Menu.Item key="inventory"><Link to="/admin/inventory">Inventory</Link></Menu.Item>
          <Menu.Item key="customers"><Link to="/admin/customers">Customers</Link></Menu.Item>
          <Menu.Item key="reports"><Link to="/admin/reports">Báo Cáo</Link></Menu.Item>
          <Menu.Item key="2"><Link to="/admin/users">Users</Link></Menu.Item>
          <Menu.Item key="3"><Link to="/admin/settings">Settings</Link></Menu.Item>
        </Menu>
      </Sider>
      <Layout>
        <Header style={{ background: '#fff', padding: '0 24px', display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
          <NotificationBell />
          <span style={{ marginRight: 16 }}>Hello, {user?.fullName}</span>
          <Button onClick={handleLogout}>Logout</Button>
        </Header>
        <Content style={{ margin: '24px 16px', padding: 24, background: '#fff', minHeight: 280 }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};

export default AdminLayout;
