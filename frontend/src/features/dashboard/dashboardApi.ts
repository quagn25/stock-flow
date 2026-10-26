import { api } from '../../store/api';

export interface DashboardMetricsDto {
  totalCustomers: number;
  pendingOrders: number;
  processingOrders: number;
  completedOrders: number;
  totalRevenue: number;
  lowStockProducts: number;

  // XNT Warehouse Inventory Metrics
  currentInventoryValue?: number;
  previousInventoryValue?: number;
  totalStockQuantity?: number;
  totalProducts?: number;
  safeStockProducts?: number;
  outOfStockProducts?: number;
  safeStockRatio?: number;

  // XNT Period Metrics
  periodInflowValue?: number;
  periodInflowQuantity?: number;
  periodInflowCount?: number;

  periodOutflowValue?: number;
  periodOutflowQuantity?: number;
  periodOutflowCount?: number;

  periodGrossProfit?: number;
  periodProfitMargin?: number;
  periodDocumentCount?: number;
}

export const dashboardApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getMetrics: builder.query<DashboardMetricsDto, string | void>({
      query: (period) => `/admin/dashboard/metrics${period ? `?period=${period}` : ''}`,
      providesTags: ['Order', 'Inventory', 'PurchaseOrder'],
    }),
  }),
});

export const { useGetMetricsQuery } = dashboardApi;
