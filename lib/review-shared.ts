export const REVIEW_IMAGE_BUCKET = 'customer-review-images';

export type CustomerImageReview = {
  id: string;
  rating: number;
  imageUrl: string;
  createdAt: string;
};

export type CommunityImageReview = CustomerImageReview & {
  productName: string;
  productSlug: string;
};
