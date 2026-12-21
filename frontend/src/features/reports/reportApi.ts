import { api } from '../../store/api';
import type {
  ReportDateRangeQuery,
  RevenueReportDto,
  SalesOverviewDto,
  TopProductsReportDto,
  InventoryReportDto,
  PurchaseSummaryDto,
  PaymentBreakdownDto,
  CustomerInsightsDto,
  MonthlyXntComboDto,
  CategoryDistributionDto,
  RecentTransactionItem,
  XntReportQuery,
  XntSummaryReportDto,
} from './types';

export const reportApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getRevenueReport: builder.query<RevenueReportDto, ReportDateRangeQuery>({
      query: (params) => ({
        url: '/reports/revenue',
        params,
      }),
      providesTags: ['Order', 'Payment'],
    }),

    getSalesOverview: builder.query<SalesOverviewDto, ReportDateRangeQuery>({
      query: (params) => ({
        url: '/reports/sales-overview',
        params,
      }),
      providesTags: ['Order'],
    }),

    getTopProducts: builder.query<TopProductsReportDto, ReportDateRangeQuery & { top?: number }>({
      query: (params) => ({
        url: '/reports/top-products',
        params,
      }),
      providesTags: ['Order', 'Product'],
    }),

    getInventoryReport: builder.query<InventoryReportDto, void>({
      query: () => '/reports/inventory-status',
      providesTags: ['Inventory', 'Product'],
    }),

    getPurchaseSummary: builder.query<PurchaseSummaryDto, ReportDateRangeQuery>({
      query: (params) => ({
        url: '/reports/purchase-summary',
        params,
      }),
      providesTags: ['PurchaseOrder', 'Supplier'],
    }),

    getPaymentBreakdown: builder.query<PaymentBreakdownDto, ReportDateRangeQuery>({
      query: (params) => ({
        url: '/reports/payment-breakdown',
        params,
      }),
      providesTags: ['Payment'],
    }),

    getCustomerInsights: builder.query<CustomerInsightsDto, ReportDateRangeQuery & { top?: number }>({
      query: (params) => ({
        url: '/reports/customer-insights',
        params,
      }),
      providesTags: ['Order', 'Customer'],
    }),

    // XNT Warehouse Analytics
    getMonthlyXntCombo: builder.query<MonthlyXntComboDto, void>({
      query: () => '/reports/xnt-combo',
      providesTags: ['Order', 'PurchaseOrder', 'Inventory'],
    }),

    getCategoryDistribution: builder.query<CategoryDistributionDto, void>({
      query: () => '/reports/category-distribution',
      providesTags: ['Inventory', 'Product'],
    }),

    getRecentTransactions: builder.query<RecentTransactionItem[], number | void>({
      query: (limit) => `/reports/recent-transactions?limit=${limit || 6}`,
      providesTags: ['Order', 'PurchaseOrder', 'InventoryTransaction'],
    }),

    getXntSummaryReport: builder.query<XntSummaryReportDto, XntReportQuery>({
      query: (params) => ({
        url: '/reports/xnt-summary',
        params,
      }),
      providesTags: ['Order', 'PurchaseOrder', 'Inventory', 'Product'],
    }),
  }),
});

export const {
  useGetRevenueReportQuery,
  useGetSalesOverviewQuery,
  useGetTopProductsQuery,
  useGetInventoryReportQuery,
  useGetPurchaseSummaryQuery,
  useGetPaymentBreakdownQuery,
  useGetCustomerInsightsQuery,
  useGetMonthlyXntComboQuery,
  useGetCategoryDistributionQuery,
  useGetRecentTransactionsQuery,
  useGetXntSummaryReportQuery,
} = reportApi;
