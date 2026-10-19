import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAppSelector } from './store/hooks';

// Pages
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';
import ForgotPassword from './pages/Auth/ForgotPassword';
import ResetPassword from './pages/Auth/ResetPassword';
import Forbidden from './pages/Error/Forbidden';
import AdminDashboard from './pages/admin/AdminDashboard';
import CategoryManagementPage from './pages/admin/CategoryManagementPage';
import StaffDashboard from './pages/staff/StaffDashboard';
import CustomerDashboard from './pages/customer/CustomerDashboard';
import CustomerProfilePage from './pages/customer/CustomerProfilePage';
import CustomerAddressPage from './pages/customer/CustomerAddressPage';
import ProductManagementPage from './pages/admin/ProductManagementPage';
import CustomerManagementPage from './pages/admin/CustomerManagementPage';
import CustomerDetailPage from './pages/admin/CustomerDetailPage';

import SupplierManagementPage from './pages/admin/SupplierManagementPage';
import PurchaseOrderManagementPage from './pages/admin/PurchaseOrderManagementPage';
import OrderManagementPage from './pages/admin/OrderManagementPage';
import PaymentManagementPage from './pages/admin/PaymentManagementPage';
import { InventoryManagementPage } from './pages/shared/InventoryManagementPage';
import ReportsPage from './pages/admin/ReportsPage';

// Layouts
import AdminLayout from './layouts/AdminLayout';
import StaffLayout from './layouts/StaffLayout';
import CustomerLayout from './layouts/CustomerLayout';

// Routes Guard
import RoleProtectedRoute from './routes/RoleProtectedRoute';

// 1. PublicRoute: Chỉ cho phép người CHƯA đăng nhập truy cập (Login, Register...)
const PublicRoute = () => {
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);

  if (isAuthenticated) {
    if (user?.roles?.includes('Admin')) return <Navigate to="/admin" replace />;
    if (user?.roles?.includes('Staff')) return <Navigate to="/staff" replace />;
    return <Navigate to="/" replace />; // Đẩy về trang chủ Customer
  }

  return <Outlet />;
};

// 2. RootGuard: Xử lý trang chủ "/"
const RootGuard = () => {
  const { isAuthenticated } = useAppSelector((state) => state.auth);

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  // Đã login thành công thì ai cũng được xem trang chủ Storefront.
  // (Lưu ý: Ngay sau khi login, PublicRoute đã tự đẩy Admin/Staff về Dashboard của họ rồi. 
  // Code ở đây chỉ chạy nếu họ chủ động gõ url "/" hoặc click link về Trang chủ)
  return <CustomerLayout />;
};

function App() {
  return (
    <Routes>
      {/* 1. Các trang Public (Chưa đăng nhập) */}
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Route>

      {/* 2. Trang lỗi chung */}
      <Route path="/403" element={<Forbidden />} />

      {/* 3. Các trang dành cho Admin */}
      <Route element={<RoleProtectedRoute allowedRoles={['Admin']} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="categories" element={<CategoryManagementPage />} />
          <Route path="products" element={<ProductManagementPage />} />
          <Route path="suppliers" element={<SupplierManagementPage />} />
          <Route path="purchase-orders" element={<PurchaseOrderManagementPage />} />
          <Route path="customers" element={<CustomerManagementPage />} />
          <Route path="customers/:id" element={<CustomerDetailPage />} />
          <Route path="orders" element={<OrderManagementPage />} />
          <Route path="payments" element={<PaymentManagementPage />} />
          <Route path="inventory" element={<InventoryManagementPage />} />
          <Route path="reports" element={<ReportsPage />} />
          {/* Thêm các route admin khác ở đây */}
        </Route>
      </Route>

      {/* 4. Các trang dành cho Staff */}
      <Route element={<RoleProtectedRoute allowedRoles={['Staff']} />}>
        <Route path="/staff" element={<StaffLayout />}>
          <Route index element={<StaffDashboard />} />
          <Route path="categories" element={<CategoryManagementPage />} />
          <Route path="products" element={<ProductManagementPage />} />
          <Route path="suppliers" element={<SupplierManagementPage />} />
          <Route path="purchase-orders" element={<PurchaseOrderManagementPage />} />
          <Route path="inventory" element={<InventoryManagementPage />} />
          {/* Thêm các route staff khác ở đây */}
        </Route>
      </Route>

      {/* 5. Trang chủ gốc "/" (Dành cho Customer, tự động điều hướng Admin/Staff) */}
      <Route path="/" element={<RootGuard />}>
        <Route index element={<CustomerDashboard />} />
        <Route path="profile" element={<CustomerProfilePage />} />
        <Route path="addresses" element={<CustomerAddressPage />} />
        {/* Thêm các route customer khác ở đây */}
      </Route>

      {/* 6. Default Route (Fallback) */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
