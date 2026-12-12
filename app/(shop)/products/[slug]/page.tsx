import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProductDetail from '@/components/product-detail';
import { getPublishedProducts, supabaseConfigured } from '@/lib/catalog';
import { getProductImageReviews } from '@/lib/image-reviews';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = (await getPublishedProducts()).find((item) => item.slug === slug);
  if (!product) return { title: 'Shop | Zaira Modesty' };
  return { title: `${product.name} | Zaira Modesty`, description: product.description.slice(0, 160), openGraph: { images: [product.image] } };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const products = await getPublishedProducts();
  const product = products.find((item) => item.slug === slug);
  if (!product) notFound();
  const reviews = await getProductImageReviews(product.id).catch(() => []);
  const bundleItems = product.bundleProductIds.map((id) => products.find((p) => p.id === id)).filter((p) => p !== undefined);
  const partOfHampers = products.filter((p) => p.kind === 'hamper' && p.bundleProductIds.includes(product.id));
  const related = products
    .filter((p) => p.id !== product.id && (p.category === product.category || p.kind === product.kind))
    .slice(0, 4);
  return (
    <ProductDetail
      product={product}
      bundleItems={bundleItems}
      partOfHampers={partOfHampers}
      related={related}
      reviews={reviews}
      reviewsEnabled={supabaseConfigured()}
    />
  );
}
