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
  stockStatus: string;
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

// 8. XNT Warehouse Analytics (New)
export interface MonthlyXntDataPoint {
  month: string;
  inflowValue: number;
  outflowValue: number;
  grossProfit: number;
}

export interface MonthlyXntComboDto {
  totalInflow12Months: number;
  totalOutflow12Months: number;
  totalGrossProfit12Months: number;
  dataPoints: MonthlyXntDataPoint[];
}

export interface CategoryDistributionItem {
  categoryId: number;
  categoryName: string;
  totalQuantity: number;
  totalValue: number;
  percentage: number;
}

export interface CategoryDistributionDto {
  grandTotalValue: number;
  grandTotalQuantity: number;
  items: CategoryDistributionItem[];
}

export interface RecentTransactionItem {
  id: string;
  code: string;
  type: 'in' | 'out';
  partnerName: string;
  itemCount: number;
  totalAmount: number;
  createdAt: string;
}

// 9. XNT Detailed Balance Report
export interface XntReportQuery {
  fromDate?: string;
  toDate?: string;
  categoryId?: number;
  searchTerm?: string;
}

export interface XntReportItemDto {
  productId: number;
  productCode: string;
  productName: string;
  categoryName: string;
  unit: string;
  costPrice: number;
  sellingPrice: number;
  beginningQuantity: number;
  beginningValue: number;
  inflowQuantity: number;
  inflowValue: number;
  outflowQuantity: number;
  outflowValue: number;
  outflowRevenue: number;
  endingQuantity: number;
  endingValue: number;
  grossProfit: number;
  grossProfitMargin: number;
}

export interface XntSummaryReportDto {
  fromDate: string;
  toDate: string;
  totalProducts: number;
  totalBeginningQuantity: number;
  totalBeginningValue: number;
  totalInflowQuantity: number;
  totalInflowValue: number;
  totalOutflowQuantity: number;
  totalOutflowValue: number;
  totalOutflowRevenue: number;
  totalEndingQuantity: number;
  totalEndingValue: number;
  totalGrossProfit: number;
  averageProfitMargin: number;
  items: XntReportItemDto[];
}
