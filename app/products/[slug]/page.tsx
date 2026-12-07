import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProductDetail from '@/components/product-detail';
import { getPublishedProducts } from '@/lib/catalog';
import { getProductImageReviews } from '@/lib/image-reviews';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = (await getPublishedProducts()).find((item) => item.slug === slug);
  if (!product) return { title: 'Shop | Zaira Modesty' };
  return {
    title: `${product.name} | Zaira Modesty`,
    description: product.description,
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = (await getPublishedProducts()).find((item) => item.slug === slug);
  if (!product) notFound();
  const reviews = await getProductImageReviews(product.id);
  const reviewsEnabled = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  return <ProductDetail product={product} reviews={reviews} reviewsEnabled={reviewsEnabled} />;
}
