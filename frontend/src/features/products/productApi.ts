import { api } from '../../store/api';
import { downloadFileWithAuth } from '../../store/authorizedDownload';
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
        const term = params.searchTerm ?? params.search;
        if (term) queryParts.push(`searchTerm=${encodeURIComponent(term)}`);
        if (params.categoryId) queryParts.push(`categoryId=${params.categoryId}`);
        if (params.isActive !== undefined) queryParts.push(`isActive=${params.isActive}`);
        if (params.pageNumber) queryParts.push(`pageNumber=${params.pageNumber}`);
        queryParts.push(`pageSize=${params.pageSize ?? 200}`);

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

export const downloadProductsExcel = async (_token?: string | null) => {
  void _token;
  await downloadFileWithAuth(
    '/Products/export-excel',
    `StockFlow_SanPham_${new Date().toISOString().slice(0, 10)}.xlsx`,
    'Không thể tải file Excel sản phẩm'
  );
};

export const downloadProductImportTemplate = async (_token?: string | null) => {
  void _token;
  await downloadFileWithAuth(
    '/Products/import-template',
    'Mau_Nhap_SanPham_StockFlow.xlsx',
    'Không thể tải file mẫu Excel'
  );
};
