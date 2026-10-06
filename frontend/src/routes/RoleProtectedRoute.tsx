import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAppSelector } from '../store/hooks';

interface RoleProtectedRouteProps {
  allowedRoles: string[];
}

export const RoleProtectedRoute: React.FC<RoleProtectedRouteProps> = ({ allowedRoles }) => {
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);

  if (!isAuthenticated) {
    // Không đăng nhập -> Đẩy ra trang login
    return <Navigate to="/login" replace />;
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
