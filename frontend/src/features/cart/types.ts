export interface AppliedCouponInfo {
  code: string;
  description?: string;
  discountType: 1 | 2;
  discountValue: number;
  discountAmount: number;
  maxDiscountAmount?: number;
  minOrderAmount?: number;
}

export interface CartItem {
  productId: number;
  sku: string;
  name: string;
  sellingPrice: number;
  quantity: number;
  categoryName?: string;
  imageUrl?: string;
}

export interface CartState {
  items: CartItem[];
  isDrawerOpen: boolean;
  isCheckoutOpen: boolean;
  appliedCoupon: AppliedCouponInfo | null;
}
