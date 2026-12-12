import Storefront from '@/components/storefront';
import { getPublishedProducts, supabaseConfigured } from '@/lib/catalog';
import { getLatestCommunityImageReviews } from '@/lib/image-reviews';
import { getViewer } from '@/lib/auth';
import { getStorefrontContent } from '@/lib/storefront-content';

export default async function HomePage() {
  const [content, products, viewer] = await Promise.all([getStorefrontContent(), getPublishedProducts(), getViewer()]);
  const communityReviews = await getLatestCommunityImageReviews(products).catch(() => []);
  return (
    <Storefront
      content={content}
      products={products}
      communityReviews={communityReviews}
      reviewsEnabled={supabaseConfigured()}
      isOwner={Boolean(viewer?.isAdmin)}
    />
  );
}
