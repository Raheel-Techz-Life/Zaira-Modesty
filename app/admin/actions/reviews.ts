'use server';

import { safeAction } from '@/lib/action-result';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAdmin } from '@/lib/admin-auth';

async function setCustomerReviewPublishedImpl(reviewIdValue: string, published: boolean) {
  const reviewId = z.string().uuid().safeParse(reviewIdValue);
  if (!reviewId.success) throw new Error('A valid review ID is required.');

  const { supabase } = await requireAdmin();
  const { data: review, error: lookupError } = await supabase.from('reviews')
    .select('product_id,image_path')
    .eq('id', reviewId.data)
    .single();
  if (lookupError) throw new Error(lookupError.message);
  if (published && !review.image_path) throw new Error('Only photo reviews can be published.');

  const { data: product, error: productError } = await supabase.from('products')
    .select('slug')
    .eq('id', review.product_id)
    .single();
  if (productError) throw new Error(productError.message);

  const { error } = await supabase.from('reviews').update({ published }).eq('id', reviewId.data);
  if (error) throw new Error(error.message);

  revalidatePath('/admin');
  revalidatePath(`/products/${product.slug}`);
}

export async function setCustomerReviewPublished(...args: Parameters<typeof setCustomerReviewPublishedImpl>) {
  return safeAction(() => setCustomerReviewPublishedImpl(...args));
}
