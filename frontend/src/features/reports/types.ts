export type GroupByPeriod = 'Day' | 'Week' | 'Month' | 'Quarter' | 'Year';

export interface ReportDateRangeQuery {
  fromDate?: string; // ISO string
  toDate?: string;
  groupBy?: GroupByPeriod;
}

// 1. Revenue
export interface RevenueDataPoint {
  period: string;
  revenue: number;
  orderCount: number;
}

export interface RevenueReportDto {
  dataPoints: RevenueDataPoint[];
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
}

// 2. Sales Overview
export interface OrderStatusBreakdown {
  status: string;
  count: number;
  percentage: number;
}

export interface SalesOverviewDto {
  totalOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  pendingOrders: number;
  totalRevenue: number;
  cancellationRate: number;
  statusBreakdown: OrderStatusBreakdown[];
}

// 3. Top Products
export interface TopProductItem {
  productId: number;
  productName: string;
  sku: string;
  totalQuantitySold: number;
  totalRevenue: number;
  orderCount: number;
}

export interface TopProductsReportDto {
  products: TopProductItem[];
}

// 4. Inventory
export interface InventoryStatusItem {
  productId: number;
  productName: string;
  sku: string;
  currentQuantity: number;
  minimumStock: number;
  stockStatus: 'Healthy' | 'Low' | 'OutOfStock' | string;
}

export interface InventoryReportDto {
  totalProducts: number;
  lowStockCount: number;
  outOfStockCount: number;
  healthyStockCount: number;
  items: InventoryStatusItem[];
}

// 5. Purchase Summary
export interface PurchaseBySupplierItem {
  supplierId: number;
  supplierName: string;
  orderCount: number;
  totalAmount: number;
}

export interface PurchaseSummaryDto {
  totalPurchaseOrders: number;
  totalPurchaseAmount: number;
  receivedCount: number;
  pendingCount: number;
  bySupplier: PurchaseBySupplierItem[];
}

// 6. Payment Breakdown
export interface PaymentMethodStat {
  method: string;
  count: number;
  amount: number;
  percentage: number;
}

export interface PaymentStatusStat {
  status: string;
  count: number;
  amount: number;
}

export interface PaymentBreakdownDto {
  totalPaidAmount: number;
  byMethod: PaymentMethodStat[];
  byStatus: PaymentStatusStat[];
}

// 7. Customer Insights
export interface TopCustomerItem {
  customerId: number;
  customerName: string;
  orderCount: number;
  totalSpent: number;
}

export interface CustomerInsightsDto {
  totalCustomers: number;
  newCustomersInPeriod: number;
  averageOrdersPerCustomer: number;
  topCustomers: TopCustomerItem[];
}
