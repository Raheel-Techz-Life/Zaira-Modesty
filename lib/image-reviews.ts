import { z } from 'zod';
import { createClient } from './supabase/server';
import { REVIEW_IMAGE_BUCKET, type CommunityImageReview, type CustomerImageReview } from './review-shared';
import type { Product } from './products';

const reviewRowSchema = z.object({
  id: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  image_path: z.string().min(1),
  created_at: z.string(),
});
const communityReviewRowSchema = reviewRowSchema.extend({
  product_id: z.string().min(1),
});

async function getSignedReviewImageUrl(
  supabase: Awaited<ReturnType<typeof createClient>>,
  imagePath: string,
): Promise<string> {
  const { data, error } = await supabase.storage
    .from(REVIEW_IMAGE_BUCKET)
    .createSignedUrl(imagePath, 60 * 60);
  if (error) throw new Error(`Could not load a customer review image: ${error.message}`);
  return data.signedUrl;
}

export async function getProductImageReviews(productId: string): Promise<CustomerImageReview[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url && !key) return [];
  if (!url || !key) throw new Error('Both Supabase URL and anonymous key are required.');

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('customer_photo_reviews')
    .select('id,rating,image_path,created_at')
    .eq('product_id', productId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load customer photo reviews: ${error.message}`);

  const parsed = z.array(reviewRowSchema).safeParse(data ?? []);
  if (!parsed.success) {
    throw new Error(`Customer photo reviews contain invalid data: ${parsed.error.issues[0]?.message ?? 'unknown review error'}`);
  }

  return Promise.all(parsed.data.map(async (review) => ({
    id: review.id,
    rating: review.rating,
    imageUrl: await getSignedReviewImageUrl(supabase, review.image_path),
    createdAt: review.created_at,
  })));
}

export async function getLatestCommunityImageReviews(products: Product[]): Promise<CommunityImageReview[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url && !key) return [];
  if (!url || !key) throw new Error('Both Supabase URL and anonymous key are required.');
  if (products.length === 0) return [];

  const productsById = new Map(products.map((product) => [product.id, product]));
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('customer_photo_reviews')
    .select('id,product_id,rating,image_path,created_at')
    .in('product_id', products.map((product) => product.id))
    .order('created_at', { ascending: false })
    .limit(4);
  if (error) throw new Error(`Could not load community photo reviews: ${error.message}`);

  const parsed = z.array(communityReviewRowSchema).safeParse(data ?? []);
  if (!parsed.success) {
    throw new Error(`Community photo reviews contain invalid data: ${parsed.error.issues[0]?.message ?? 'unknown review error'}`);
  }

  return Promise.all(parsed.data.map(async (review) => {
    const product = productsById.get(review.product_id);
    if (!product) throw new Error(`Community photo review ${review.id} references an unavailable product.`);
    return {
      id: review.id,
      rating: review.rating,
      imageUrl: await getSignedReviewImageUrl(supabase, review.image_path),
      createdAt: review.created_at,
      productName: product.name,
      productSlug: product.slug,
    };
  }));
}
