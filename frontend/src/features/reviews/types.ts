export type ReviewStatus = 1 | 2 | 3; // 1: Pending (Chờ duyệt), 2: Approved (Đã duyệt), 3: Rejected (Từ chối/Ẩn)

export interface ProductReviewDto {
  id: number;
  productId: number;
  productName: string;
  customerId: number;
  customerName: string;
  rating: number;
  comment: string;
  status: ReviewStatus;
  isVerifiedPurchase: boolean;
  createdAt: string;
}

export interface RatingSummaryDto {
  averageRating: number;
  totalReviews: number;
  star5: number;
  star4: number;
  star3: number;
  star2: number;
  star1: number;
}

export interface ProductReviewsResultDto {
  summary: RatingSummaryDto;
  reviews: ProductReviewDto[];
}

export interface CreateProductReviewRequest {
  rating: number;
  comment: string;
}

export interface AdminReviewQuery {
  productId?: number;
  status?: ReviewStatus;
  rating?: number;
  pageNumber?: number;
  pageSize?: number;
}

export interface AdminReviewPagedResult {
  items: ProductReviewDto[];
  totalCount: number;
}
