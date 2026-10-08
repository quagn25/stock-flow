import api from '../../services/api';

export interface DashboardMetricsDto {
  totalCustomers: number;
  pendingOrders: number;
  processingOrders: number;
  completedOrders: number;
  totalRevenue: number;
  lowStockProducts: number;
}

export const dashboardApi = {
  getMetrics: async (): Promise<DashboardMetricsDto> => {
    const response = await api.get<DashboardMetricsDto>('/api/admin/dashboard/metrics');
    return response.data;
  },
};
