import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAppSelector } from '../store/hooks';

interface RoleProtectedRouteProps {
  allowedRoles: string[];
}

export const RoleProtectedRoute: React.FC<RoleProtectedRouteProps> = ({ allowedRoles }) => {
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);
  const location = useLocation();

  if (!isAuthenticated || !user) {
    // Không đăng nhập hoặc chưa có thông tin user -> Chuyển về login kèm location để quay lại
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Admin có quyền cao nhất nên luôn được bypass kiểm tra quyền
  const isAdmin = user?.roles?.includes('Admin');
  const hasRequiredRole = isAdmin || user?.roles?.some((role) => allowedRoles.includes(role));

  if (!hasRequiredRole) {
    // Đã đăng nhập nhưng không đủ quyền -> Đẩy ra trang 403 Forbidden
    return <Navigate to="/403" replace />;
  }

  // Nếu đủ quyền -> Cho phép render component con (Outlet)
  return <Outlet />;
};

export default RoleProtectedRoute;
