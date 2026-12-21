export type DiscountType = 1 | 2; // 1: Percentage, 2: FixedAmount

export interface CouponDto {
  id: number;
  code: string;
  description?: string;
  discountType: DiscountType;
  discountValue: number;
  maxDiscountAmount?: number;
  minOrderAmount?: number;
  startDate?: string;
  endDate?: string;
  usageLimit?: number;
  timesUsed: number;
  isActive: boolean;
  createdAt: string;
  isExpired: boolean;
  isExhausted: boolean;
}

export interface CouponListQuery {
  pageNumber?: number;
  pageSize?: number;
  search?: string;
  discountType?: DiscountType;
  isActive?: boolean;
  statusFilter?: 'all' | 'active' | 'expired' | 'exhausted' | 'inactive';
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}

export interface CreateCouponRequest {
  code: string;
  description?: string;
  discountType: DiscountType;
  discountValue: number;
  maxDiscountAmount?: number;
  minOrderAmount?: number;
  startDate?: string;
  endDate?: string;
  usageLimit?: number;
  isActive?: boolean;
}

export interface UpdateCouponRequest {
  code: string;
  description?: string;
  discountType: DiscountType;
  discountValue: number;
  maxDiscountAmount?: number;
  minOrderAmount?: number;
  startDate?: string;
  endDate?: string;
  usageLimit?: number;
  isActive: boolean;
}

export interface AvailableCouponDto {
  code: string;
  description?: string;
  discountType: DiscountType;
  discountValue: number;
  maxDiscountAmount?: number;
  minOrderAmount?: number;
  endDate?: string;
}

export interface ValidateCouponRequest {
  code: string;
  orderAmount: number;
}

export interface ValidateCouponResponse {
  isValid: boolean;
  errorMessage?: string;
  code: string;
  description?: string;
  discountType: DiscountType;
  discountValue: number;
  discountAmount: number;
  finalAmount: number;
}

export interface PagedCouponsResponse {
  items: CouponDto[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}
