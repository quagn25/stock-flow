import { api } from '../../store/api';

export interface DashboardMetricsDto {
  totalCustomers: number;
  pendingOrders: number;
  processingOrders: number;
  completedOrders: number;
  totalRevenue: number;
  lowStockProducts: number;
}

export const dashboardApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getMetrics: builder.query<DashboardMetricsDto, void>({
      query: () => '/admin/dashboard/metrics',
    }),
  }),
});

export const { useGetMetricsQuery } = dashboardApi;
