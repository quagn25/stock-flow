import { api } from '../../store/api';
import type {
  ProductDto,
  CreateProductRequest,
  UpdateProductRequest,
  ProductListQuery,
  ProductImportResult,
} from './types';

export const productApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getProducts: builder.query<ProductDto[], ProductListQuery>({
      query: (params) => {
        let url = '/Products';
        const queryParts = [];
        if (params.search) queryParts.push(`search=${encodeURIComponent(params.search)}`);
        if (params.categoryId) queryParts.push(`categoryId=${params.categoryId}`);
        if (params.isActive !== undefined) queryParts.push(`isActive=${params.isActive}`);
        
        if (queryParts.length > 0) {
          url += '?' + queryParts.join('&');
        }
        return url;
      },
      providesTags: ['Product'],
    }),
    getProductById: builder.query<ProductDto, number>({
      query: (id) => `/Products/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Product', id }],
    }),
    createProduct: builder.mutation<ProductDto, CreateProductRequest>({
      query: (data) => ({
        url: '/Products',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Product'],
    }),
    updateProduct: builder.mutation<void, { id: number; data: UpdateProductRequest }>({
      query: ({ id, data }) => ({
        url: `/Products/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Product', id },
        'Product',
      ],
    }),
    toggleProductStatus: builder.mutation<void, number>({
      query: (id) => ({
        url: `/Products/${id}/status`,
        method: 'PATCH',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Product', id },
        'Product',
      ],
    }),
    importProductsExcel: builder.mutation<ProductImportResult, FormData>({
      query: (formData) => ({
        url: '/Products/import-excel',
        method: 'POST',
        body: formData,
      }),
      invalidatesTags: ['Product', 'Inventory', 'Category', 'InventoryTransaction'],
    }),
  }),
});

export const {
  useGetProductsQuery,
  useGetProductByIdQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useToggleProductStatusMutation,
  useImportProductsExcelMutation,
} = productApi;

export const downloadProductsExcel = async (token?: string | null) => {
  const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5075/api';
  const response = await fetch(`${baseUrl}/Products/export-excel`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) throw new Error('Không thể tải file Excel sản phẩm');
  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `StockFlow_SanPham_${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
};

export const downloadProductImportTemplate = async (token?: string | null) => {
  const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5075/api';
  const response = await fetch(`${baseUrl}/Products/import-template`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) throw new Error('Không thể tải file mẫu Excel');
  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Mau_Nhap_SanPham_StockFlow.xlsx';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
};
