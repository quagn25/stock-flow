export type AdminUserRole = 'Admin' | 'Staff' | 'Customer';

export type AdminUserSortBy = 'createdAt' | 'fullName';

export type SortDirection = 'asc' | 'desc';

export interface AdminUserListItem {
  id: string;
  fullName: string;
  email: string;
  role: AdminUserRole | string;
  isActive: boolean;
  createdAt: string;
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

export interface PagedList<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}
