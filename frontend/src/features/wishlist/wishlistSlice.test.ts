import { describe, it, expect, beforeEach } from 'vitest';
import wishlistReducer, {
  addToWishlist,
  removeFromWishlist,
  toggleWishlist,
  clearWishlist,
  selectWishlistItems,
  selectWishlistCount,
  selectIsWishlisted,
} from './wishlistSlice';
import type { ProductDto } from '../products/types';
import type { RootState } from '../../store';

const mockProduct1: ProductDto = {
  id: 1,
  sku: 'SP-001',
  name: 'Cà chua Cherry Organic',
  sellingPrice: 45000,
  costPrice: 30000,
  categoryId: 2,
  categoryName: 'Rau Củ Quả',
  isActive: true,
  createdAt: '2026-01-01T00:00:00Z',
  imageUrl: 'https://example.com/cáchua.jpg',
  unit: 'Kg',
};

const mockProduct2: ProductDto = {
  id: 2,
  sku: 'SP-002',
  name: 'Rau Xà Lách Thủy Canh',
  sellingPrice: 35000,
  costPrice: 20000,
  categoryId: 2,
  categoryName: 'Rau Củ Quả',
  isActive: true,
  createdAt: '2026-01-01T00:00:00Z',
  imageUrl: 'https://example.com/xalach.jpg',
  unit: 'Gói',
};

describe('wishlistSlice', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('should return initial state with empty items', () => {
    const state = wishlistReducer(undefined, { type: 'unknown' });
    expect(state.items).toEqual([]);
  });

  it('should handle addToWishlist', () => {
    let state = wishlistReducer({ items: [] }, addToWishlist(mockProduct1));
    expect(state.items).toHaveLength(1);
    expect(state.items[0].id).toBe(1);

    // Duplicate item should not be added
    state = wishlistReducer(state, addToWishlist(mockProduct1));
    expect(state.items).toHaveLength(1);
  });

  it('should handle removeFromWishlist', () => {
    const initialState = { items: [mockProduct1, mockProduct2] };
    const state = wishlistReducer(initialState, removeFromWishlist(1));
    expect(state.items).toHaveLength(1);
    expect(state.items[0].id).toBe(2);
  });

  it('should handle toggleWishlist', () => {
    // 1. Add via toggle
    let state = wishlistReducer({ items: [] }, toggleWishlist(mockProduct1));
    expect(state.items).toHaveLength(1);
    expect(state.items[0].id).toBe(1);

    // 2. Remove via toggle
    state = wishlistReducer(state, toggleWishlist(mockProduct1));
    expect(state.items).toHaveLength(0);
  });

  it('should handle clearWishlist', () => {
    const initialState = { items: [mockProduct1, mockProduct2] };
    const state = wishlistReducer(initialState, clearWishlist());
    expect(state.items).toHaveLength(0);
  });

  it('should select wishlist items, count, and check if item is wishlisted', () => {
    const mockRootState = {
      wishlist: { items: [mockProduct1] },
    } as unknown as RootState;

    expect(selectWishlistItems(mockRootState)).toEqual([mockProduct1]);
    expect(selectWishlistCount(mockRootState)).toBe(1);
    expect(selectIsWishlisted(1)(mockRootState)).toBe(true);
    expect(selectIsWishlisted(999)(mockRootState)).toBe(false);
  });
});
