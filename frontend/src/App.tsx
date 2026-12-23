import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from './store/hooks';
import { API_BASE_URL, authRefreshMutex, clearSessionState } from './store/api';
import { setCredentials, markSessionInitialized } from './features/auth/authSlice';
import type { AuthResponse } from './features/auth/types';

// Error Boundary & Skeleton Loaders
import {
  ChunkErrorBoundary,
  PageSkeleton,
  DashboardSkeleton,
  TablePageSkeleton,
  DetailPageSkeleton,
  AuthPageSkeleton,
} from './components/common';

// Layouts (giữ sync để khung app hiển thị ngay lập tức không bị giật)
import AdminLayout from './layouts/AdminLayout';
import StaffLayout from './layouts/StaffLayout';
import CustomerLayout from './layouts/CustomerLayout';

// Route Guards
import RoleProtectedRoute from './routes/RoleProtectedRoute';

// 1. Auth Feature Pages (Lazy Loaded)
const Login = lazy(() => import('./features/auth/pages/LoginPage'));
const Register = lazy(() => import('./features/auth/pages/RegisterPage'));
const ForgotPassword = lazy(() => import('./features/auth/pages/ForgotPasswordPage'));
const ResetPassword = lazy(() => import('./features/auth/pages/ResetPasswordPage'));

// 2. Dashboard Feature Pages (Lazy Loaded)
const AdminDashboard = lazy(() => import('./features/dashboard/pages/AdminDashboard'));
const StaffDashboard = lazy(() => import('./features/dashboard/pages/StaffDashboard'));
const CustomerDashboard = lazy(() => import('./features/dashboard/pages/CustomerDashboard'));
const ShopPage = lazy(() => import('./features/products/pages/ShopPage'));
const ProductDetailPage = lazy(() => import('./features/products/pages/ProductDetailPage'));
const OrderSuccessPage = lazy(() => import('./features/orders/pages/OrderSuccessPage'));
const AboutPage = lazy(() => import('./features/content/pages/AboutPage'));
const ContactPage = lazy(() => import('./features/content/pages/ContactPage'));
const BlogListPage = lazy(() => import('./features/content/pages/BlogListPage'));
const BlogDetailPage = lazy(() => import('./features/content/pages/BlogDetailPage'));

// 3. Domain Management Pages (Lazy Loaded)
const CategoryManagementPage = lazy(() => import('./features/categories/pages/CategoryManagementPage'));
const ProductManagementPage = lazy(() => import('./features/products/pages/ProductManagementPage'));
const SupplierManagementPage = lazy(() => import('./features/suppliers/pages/SupplierManagementPage'));
const PurchaseOrderManagementPage = lazy(() => import('./features/purchaseOrders/pages/PurchaseOrderManagementPage'));
const OrderManagementPage = lazy(() => import('./features/orders/pages/OrderManagementPage'));
const CustomerOrdersPage = lazy(() => import('./features/orders/pages/CustomerOrdersPage'));
const PaymentManagementPage = lazy(() => import('./features/payments/pages/PaymentManagementPage'));
const InventoryManagementPage = lazy(() => import('./features/inventory/pages/InventoryManagementPage'));
const CustomerManagementPage = lazy(() => import('./features/customers/pages/CustomerManagementPage'));
const ReviewManagementPage = lazy(() => import('./features/reviews/pages/ReviewManagementPage'));
const CustomerDetailPage = lazy(() => import('./features/customers/pages/CustomerDetailPage'));
const CustomerProfilePage = lazy(() => import('./features/customers/pages/CustomerProfilePage'));
const CustomerAddressPage = lazy(() => import('./features/customers/pages/CustomerAddressPage'));
const ReportsPage = lazy(() => import('./features/reports/pages/ReportsPage'));
const XntReportPage = lazy(() => import('./features/reports/pages/XntReportPage'));
const PosPage = lazy(() => import('./features/pos/pages/PosPage'));
const CouponManagementPage = lazy(() => import('./features/coupons/pages/CouponManagementPage'));
const AdminProfilePage = lazy(() => import('./features/admin/pages/AdminProfilePage'));
const StaffManagementPage = lazy(() => import('./features/admin/pages/StaffManagementPage'));
const UserManagementPage = lazy(() => import('./features/admin/users/pages/UserManagementPage'));
const StoreSettingsPage = lazy(() => import('./features/admin/pages/StoreSettingsPage'));
const StaffProfilePage = lazy(() => import('./features/staff/pages/StaffProfilePage'));
const WishlistPage = lazy(() => import('./features/wishlist/pages/WishlistPage'));

// 4. Common Error Pages
const Forbidden = lazy(() => import('./components/common/Forbidden'));
const NotFoundPage = lazy(() => import('./pages/Error/NotFoundPage'));

// PublicRoute: Chỉ cho phép người CHƯA đăng nhập truy cập (Login, Register...)
const PublicRoute = () => {
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);

  if (isAuthenticated && user) {
    if (user.roles?.includes('Admin')) return <Navigate to="/admin" replace />;
    if (user.roles?.includes('Staff')) return <Navigate to="/staff" replace />;
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

// CustomerAuthGuard: Bảo vệ các trang yêu cầu khách hàng đăng nhập (Orders, Profile, Addresses)
const CustomerAuthGuard = () => {
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);
  const location = useLocation();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
};

function App() {
  const dispatch = useAppDispatch();
  const { sessionInitialized } = useAppSelector((state) => state.auth);

  useEffect(() => {
    if (sessionInitialized) return;
    let cancelled = false;

    const hydrateSession = async () => {
      const release = await authRefreshMutex.acquire();
      try {
        const res = await fetch(`${API_BASE_URL}/auth/refresh-token`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accessToken: '', refreshToken: '' }),
        });
        if (cancelled) return;
        if (res.ok) {
          const data = (await res.json()) as AuthResponse;
          dispatch(setCredentials(data));
        } else {
          clearSessionState(dispatch);
        }
      } catch {
        if (!cancelled) {
          clearSessionState(dispatch);
        }
      } finally {
        if (!cancelled) {
          dispatch(markSessionInitialized());
        }
        release();
      }
    };

    void hydrateSession();
    return () => {
      cancelled = true;
    };
  }, [dispatch, sessionInitialized]);

  return (
    <ChunkErrorBoundary>
      <Routes>
        {/* 1. Các trang Public (Chưa đăng nhập) bọc trong AuthPageSkeleton */}
        <Route element={<PublicRoute />}>
          <Route
            path="/login"
            element={
              <Suspense fallback={<AuthPageSkeleton />}>
                <Login />
              </Suspense>
            }
          />
          <Route
            path="/register"
            element={
              <Suspense fallback={<AuthPageSkeleton />}>
                <Register />
              </Suspense>
            }
          />
          <Route
            path="/forgot-password"
            element={
              <Suspense fallback={<AuthPageSkeleton />}>
                <ForgotPassword />
              </Suspense>
            }
          />
          <Route
            path="/reset-password"
            element={
              <Suspense fallback={<AuthPageSkeleton />}>
                <ResetPassword />
              </Suspense>
            }
          />
        </Route>

        {/* 2. Trang lỗi phân quyền 403 */}
        <Route
          path="/403"
          element={
            <Suspense fallback={<PageSkeleton type="generic" />}>
              <Forbidden />
            </Suspense>
          }
        />

        {/* 3. Phân hệ Admin Console */}
        <Route element={<RoleProtectedRoute allowedRoles={['Admin']} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route
              index
              element={
                <Suspense fallback={<DashboardSkeleton />}>
                  <AdminDashboard />
                </Suspense>
              }
            />
            <Route
              path="categories"
              element={
                <Suspense fallback={<TablePageSkeleton />}>
                  <CategoryManagementPage />
                </Suspense>
              }
            />
            <Route
              path="products"
              element={
                <Suspense fallback={<TablePageSkeleton />}>
                  <ProductManagementPage />
                </Suspense>
              }
            />
            <Route
              path="suppliers"
              element={
                <Suspense fallback={<TablePageSkeleton />}>
                  <SupplierManagementPage />
                </Suspense>
              }
            />
            <Route
              path="purchase-orders"
              element={
                <Suspense fallback={<TablePageSkeleton />}>
                  <PurchaseOrderManagementPage />
                </Suspense>
              }
            />
            <Route
              path="customers"
              element={
                <Suspense fallback={<TablePageSkeleton />}>
                  <CustomerManagementPage />
                </Suspense>
              }
            />
            <Route
              path="customers/:id"
              element={
                <Suspense fallback={<DetailPageSkeleton />}>
                  <CustomerDetailPage />
                </Suspense>
              }
            />
            <Route
              path="orders"
              element={
                <Suspense fallback={<TablePageSkeleton />}>
                  <OrderManagementPage />
                </Suspense>
              }
            />
            <Route
              path="coupons"
              element={
                <Suspense fallback={<TablePageSkeleton />}>
                  <CouponManagementPage />
                </Suspense>
              }
            />
            <Route
              path="pos"
              element={
                <Suspense fallback={<TablePageSkeleton />}>
                  <PosPage />
                </Suspense>
              }
            />
            <Route
              path="payments"
              element={
                <Suspense fallback={<TablePageSkeleton />}>
                  <PaymentManagementPage />
                </Suspense>
              }
            />
            <Route
              path="inventory"
              element={
                <Suspense fallback={<TablePageSkeleton />}>
                  <InventoryManagementPage />
                </Suspense>
              }
            />
                        <Route
              path="reviews"
              element={
                <Suspense fallback={<TablePageSkeleton />}>
                  <ReviewManagementPage />
                </Suspense>
              }
            />
            <Route
              path="reports/xnt"
              element={
                <Suspense fallback={<TablePageSkeleton />}>
                  <XntReportPage />
                </Suspense>
              }
            />
            <Route
              path="reports"
              element={
                <Suspense fallback={<TablePageSkeleton />}>
                  <ReportsPage />
                </Suspense>
              }
            />
            <Route
              path="staff"
              element={
                <Suspense fallback={<TablePageSkeleton />}>
                  <StaffManagementPage />
                </Suspense>
              }
            />
            <Route
              path="users"
              element={
                <Suspense fallback={<TablePageSkeleton />}>
                  <UserManagementPage />
                </Suspense>
              }
            />
            <Route
              path="settings"
              element={
                <Suspense fallback={<TablePageSkeleton />}>
                  <StoreSettingsPage />
                </Suspense>
              }
            />
            <Route
              path="profile"
              element={
                <Suspense fallback={<DetailPageSkeleton />}>
                  <AdminProfilePage />
                </Suspense>
              }
            />
          </Route>
        </Route>

        {/* 4. Phân hệ Staff Console */}
        <Route element={<RoleProtectedRoute allowedRoles={['Staff']} />}>
          <Route path="/staff" element={<StaffLayout />}>
            <Route
              index
              element={
                <Suspense fallback={<DashboardSkeleton />}>
                  <StaffDashboard />
                </Suspense>
              }
            />
            <Route
              path="categories"
              element={
                <Suspense fallback={<TablePageSkeleton />}>
                  <CategoryManagementPage />
                </Suspense>
              }
            />
            <Route
              path="products"
              element={
                <Suspense fallback={<TablePageSkeleton />}>
                  <ProductManagementPage />
                </Suspense>
              }
            />
            <Route
              path="suppliers"
              element={
                <Suspense fallback={<TablePageSkeleton />}>
                  <SupplierManagementPage />
                </Suspense>
              }
            />
            <Route
              path="purchase-orders"
              element={
                <Suspense fallback={<TablePageSkeleton />}>
                  <PurchaseOrderManagementPage />
                </Suspense>
              }
            />
            <Route
              path="inventory"
              element={
                <Suspense fallback={<TablePageSkeleton />}>
                  <InventoryManagementPage />
                </Suspense>
              }
            />
            <Route
              path="pos"
              element={
                <Suspense fallback={<TablePageSkeleton />}>
                  <PosPage />
                </Suspense>
              }
            />
            <Route
              path="orders"
              element={
                <Suspense fallback={<TablePageSkeleton />}>
                  <OrderManagementPage />
                </Suspense>
              }
            />
            <Route
              path="profile"
              element={
                <Suspense fallback={<DetailPageSkeleton />}>
                  <StaffProfilePage />
                </Suspense>
              }
            />
          </Route>
        </Route>

        {/* 5. Phân hệ Khách hàng / Storefront */}
        <Route path="/" element={<CustomerLayout />}>
          {/* Public Storefront Routes */}
          <Route
            index
            element={
              <Suspense fallback={<DashboardSkeleton />}>
                <CustomerDashboard />
              </Suspense>
            }
          />
          <Route
            path="shop"
            element={
              <Suspense fallback={<TablePageSkeleton />}>
                <ShopPage />
              </Suspense>
            }
          />
          <Route
            path="wishlist"
            element={
              <Suspense fallback={<TablePageSkeleton />}>
                <WishlistPage />
              </Suspense>
            }
          />
          <Route
            path="products/:id"
            element={
              <Suspense fallback={<DetailPageSkeleton />}>
                <ProductDetailPage />
              </Suspense>
            }
          />
          <Route
            path="order-success/:orderId"
            element={
              <Suspense fallback={<DetailPageSkeleton />}>
                <OrderSuccessPage />
              </Suspense>
            }
          />
          <Route
            path="about"
            element={
              <Suspense fallback={<DetailPageSkeleton />}>
                <AboutPage />
              </Suspense>
            }
          />
          <Route
            path="contact"
            element={
              <Suspense fallback={<DetailPageSkeleton />}>
                <ContactPage />
              </Suspense>
            }
          />
          <Route
            path="blogs"
            element={
              <Suspense fallback={<TablePageSkeleton />}>
                <BlogListPage />
              </Suspense>
            }
          />
          <Route
            path="blogs/:id"
            element={
              <Suspense fallback={<DetailPageSkeleton />}>
                <BlogDetailPage />
              </Suspense>
            }
          />

          {/* Protected Customer Routes (Cần đăng nhập) */}
          <Route element={<CustomerAuthGuard />}>
            <Route
              path="orders"
              element={
                <Suspense fallback={<TablePageSkeleton />}>
                  <CustomerOrdersPage />
                </Suspense>
              }
            />
            <Route
              path="profile"
              element={
                <Suspense fallback={<DetailPageSkeleton />}>
                  <CustomerProfilePage />
                </Suspense>
              }
            />
            <Route
              path="addresses"
              element={
                <Suspense fallback={<DetailPageSkeleton />}>
                  <CustomerAddressPage />
                </Suspense>
              }
            />
          </Route>
        </Route>

        {/* 6. Fallback */}
        <Route
          path="*"
          element={
            <Suspense fallback={<PageSkeleton />}>
              <NotFoundPage />
            </Suspense>
          }
        />
      </Routes>
    </ChunkErrorBoundary>
  );
}

export default App;

