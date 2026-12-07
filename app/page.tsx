import Storefront from '@/components/storefront';
import { getPublishedProducts } from '@/lib/catalog';
import { getLatestCommunityImageReviews } from '@/lib/image-reviews';
import { isCurrentUserAdmin } from '@/lib/admin-auth';
import { createClient } from '@/lib/supabase/server';
import { defaultStorefrontContent, storefrontContentSchema } from '@/lib/storefront-content';

async function getStorefrontContent() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url && !key) return defaultStorefrontContent;
  if (!url || !key) throw new Error('Both Supabase URL and anonymous key are required.');

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('storefront_content')
    .select('content')
    .eq('id', 'homepage')
    .maybeSingle();
  if (error) throw new Error(`Could not load storefront content: ${error.message}`);
  if (!data) return defaultStorefrontContent;

  const parsed = storefrontContentSchema.safeParse(data.content);
  if (!parsed.success) {
    throw new Error(`Saved storefront content is invalid: ${parsed.error.issues[0]?.message ?? 'unknown content error'}`);
  }
  return parsed.data;
}

export default async function HomePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [content, products, isOwner] = await Promise.all([
    getStorefrontContent(),
    getPublishedProducts(),
    isCurrentUserAdmin(),
  ]);
  const communityReviews = await getLatestCommunityImageReviews(products);
  const { tag } = await searchParams;
  const reviewsEnabled = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  return <Storefront content={content} products={products} communityReviews={communityReviews} reviewsEnabled={reviewsEnabled} isOwner={isOwner} initialSearch={typeof tag === 'string' ? tag : ''} />;
}
