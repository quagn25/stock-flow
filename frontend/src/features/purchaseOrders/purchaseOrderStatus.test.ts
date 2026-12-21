import { describe, it, expect } from 'vitest';
import { PurchaseOrderStatus } from './types';

describe('PurchaseOrderStatus enum', () => {
  it('aligns with backend enum values: Draft=1, Ordered=2, Received=3, Cancelled=4', () => {
    expect(PurchaseOrderStatus.Draft).toBe(1);
    expect(PurchaseOrderStatus.Ordered).toBe(2);
    expect(PurchaseOrderStatus.Received).toBe(3);
    expect(PurchaseOrderStatus.Cancelled).toBe(4);
  });
});
