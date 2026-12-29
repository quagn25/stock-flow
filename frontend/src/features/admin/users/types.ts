export type AdminUserRole = 'Admin' | 'Staff' | 'Customer';

export type AdminUserSortBy = 'createdAt' | 'fullName';

export type SortDirection = 'asc' | 'desc';

export type LockoutDuration = '15m' | '1h' | '24h' | 'permanent';

export type LockoutAction = 'lock' | 'unlock';

export interface AdminUserListItem {
  id: string;
  fullName: string;
  email: string;
  role: AdminUserRole | string;
  isActive: boolean;
  createdAt: string;
  isLockedOut?: boolean;
  lockoutEnd?: string | null;
}

export interface AdminUserDetail {
  id: string;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  role: AdminUserRole | string;
  roles: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt?: string | null;
  customerId?: number | null;
  customerCode?: string | null;
  isLockedOut?: boolean;
  lockoutEnd?: string | null;
  accessFailedCount?: number;
}

export interface AdminUserListQuery {
  search?: string;
  role?: AdminUserRole;
  isActive?: boolean;
  page?: number;
  pageSize?: number;
  sortBy?: AdminUserSortBy;
  sortDirection?: SortDirection;
}

export interface UpdateAdminUserProfileRequest {
  fullName: string;
  phoneNumber: string | null;
  email?: string | null;
}

export interface UpdateAdminUserStatusRequest {
  isActive: boolean;
}

export interface UpdateAdminUserLockoutRequest {
  action: LockoutAction;
  duration?: LockoutDuration | null;
}

export interface UpdateAdminUserRoleRequest {
  role: AdminUserRole;
}

export interface AdminResetPasswordResponse {
  temporaryPassword: string;
  unlocked: boolean;
}

export interface PagedList<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}
