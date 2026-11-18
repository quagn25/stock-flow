import { http, HttpResponse } from 'msw'

export const handlers = [
  http.get('http://localhost:5075/api/inventory/alerts/low-stock', () => {
    return HttpResponse.json({
      items: [
        {
          productId: 1,
          productName: 'Product 1',
          sku: 'P001',
          quantity: 2,
          minimumStock: 5,
        },
      ],
      totalCount: 1,
      pageNumber: 1,
      pageSize: 5,
      totalPages: 1,
    })
  }),
]
