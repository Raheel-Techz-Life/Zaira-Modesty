import type { Metadata } from 'next';
import CollectionBrowser from '@/components/collection-browser';
import { getPublishedProducts } from '@/lib/catalog';

export const metadata: Metadata = {
  title: 'Shop Collections | Zaira Modesty',
  description: 'Browse hijabs by fabric, discover accessories, and find a piece that feels like you.',
};

export default async function CollectionsPage() {
  const products = await getPublishedProducts();
  return <CollectionBrowser products={products} />;
}
