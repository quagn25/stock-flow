import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { CartItem, CartState, AppliedCouponInfo } from './types';

const CART_STORAGE_KEY = 'stockflow_customer_cart';
const COUPON_STORAGE_KEY = 'stockflow_applied_coupon';

const loadCartFromStorage = (): CartItem[] => {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
};

const loadCouponFromStorage = (): AppliedCouponInfo | null => {
  try {
    const raw = localStorage.getItem(COUPON_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const saveCartToStorage = (items: CartItem[]) => {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch (e) {
    console.error('Failed to save cart to localStorage', e);
  }
};

const saveCouponToStorage = (coupon: AppliedCouponInfo | null) => {
  try {
    if (coupon) {
      localStorage.setItem(COUPON_STORAGE_KEY, JSON.stringify(coupon));
    } else {
      localStorage.removeItem(COUPON_STORAGE_KEY);
    }
  } catch (e) {
    console.error('Failed to save coupon to localStorage', e);
  }
};

const initialState: CartState = {
  items: loadCartFromStorage(),
  isDrawerOpen: false,
  isCheckoutOpen: false,
  appliedCoupon: loadCouponFromStorage(),
};

export interface CouponCalculation {
  currentDiscount: number;
  couponBelowMin: boolean;
  finalTotal: number;
}

export function calculateCouponDiscount(
  appliedCoupon: AppliedCouponInfo | null,
  subTotal: number
): CouponCalculation {
  let currentDiscount = 0;
  let couponBelowMin = false;

  if (appliedCoupon && subTotal > 0) {
    if (appliedCoupon.minOrderAmount && subTotal < appliedCoupon.minOrderAmount) {
      couponBelowMin = true;
    } else if (appliedCoupon.discountType === 1) {
      currentDiscount = Math.round(subTotal * (appliedCoupon.discountValue / 100));
      if (
        appliedCoupon.maxDiscountAmount &&
        appliedCoupon.maxDiscountAmount > 0 &&
        currentDiscount > appliedCoupon.maxDiscountAmount
      ) {
        currentDiscount = appliedCoupon.maxDiscountAmount;
      }
    } else {
      currentDiscount = Math.min(appliedCoupon.discountValue || appliedCoupon.discountAmount, subTotal);
    }
  }

  return {
    currentDiscount,
    couponBelowMin,
    finalTotal: Math.max(0, subTotal - currentDiscount),
  };
}

export const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addToCart: (state, action: PayloadAction<{ item: Omit<CartItem, 'quantity'>; quantity?: number }>) => {
      const { item, quantity = 1 } = action.payload;
      const existing = state.items.find((i) => i.productId === item.productId);

      if (existing) {
        existing.quantity += quantity;
      } else {
        state.items.push({ ...item, quantity });
      }

      saveCartToStorage(state.items);
      state.isDrawerOpen = true; // Mở drawer giỏ hàng khi thêm
    },

    removeFromCart: (state, action: PayloadAction<number>) => {
      state.items = state.items.filter((i) => i.productId !== action.payload);
      saveCartToStorage(state.items);
    },

    updateQuantity: (state, action: PayloadAction<{ productId: number; quantity: number }>) => {
      const { productId, quantity } = action.payload;
      if (quantity <= 0) {
        state.items = state.items.filter((i) => i.productId !== productId);
      } else {
        const item = state.items.find((i) => i.productId === productId);
        if (item) {
          item.quantity = quantity;
        }
      }
      saveCartToStorage(state.items);
    },

    clearCart: (state) => {
      state.items = [];
      state.appliedCoupon = null;
      localStorage.removeItem(CART_STORAGE_KEY);
      localStorage.removeItem(COUPON_STORAGE_KEY);
    },

    setCartDrawerOpen: (state, action: PayloadAction<boolean>) => {
      state.isDrawerOpen = action.payload;
    },

    setCheckoutOpen: (state, action: PayloadAction<boolean>) => {
      state.isCheckoutOpen = action.payload;
    },

    applyCoupon: (state, action: PayloadAction<AppliedCouponInfo>) => {
      state.appliedCoupon = action.payload;
      saveCouponToStorage(action.payload);
    },

    removeCoupon: (state) => {
      state.appliedCoupon = null;
      saveCouponToStorage(null);
    },
  },
});

export const {
  addToCart,
  removeFromCart,
  updateQuantity,
  clearCart,
  setCartDrawerOpen,
  setCheckoutOpen,
  applyCoupon,
  removeCoupon,
} = cartSlice.actions;

export default cartSlice.reducer;
