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
}
