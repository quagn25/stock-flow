/* eslint-disable @typescript-eslint/no-empty-object-type */
export interface CustomerProfile {
  id: number;
  userId: string;
  customerCode: string;
  fullName: string;
  email: string;
  phoneNumber: string;
}

export interface CustomerAddress {
  id: number;
  recipientName: string;
  phone: string;
  addressLine: string;
  ward: string;
  district: string;
  province: string;
  isDefault: boolean;
}

export interface UpdateCustomerProfileRequest {
  fullName: string;
  phoneNumber: string;
}

export interface CreateCustomerAddressRequest {
  recipientName: string;
  phone: string;
  addressLine: string;
  ward: string;
  district: string;
  province: string;
  isDefault: boolean;
}

export interface UpdateCustomerAddressRequest extends CreateCustomerAddressRequest {
}

export interface PagedList<T> {
  items: T[];
  totalCount: number;
  page?: number;
  pageNumber?: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface CustomerSummary {
  id: number;
  userId: string;
  customerCode: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  totalOrders: number;
  createdAt: string;
}

export interface CustomerListQuery {
  searchTerm?: string;
  pageNumber?: number;
  pageSize?: number;
}
