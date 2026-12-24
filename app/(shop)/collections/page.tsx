import type { Metadata } from 'next';
import CollectionBrowser from '@/components/collection-browser';
import { getPublishedProducts } from '@/lib/catalog';

export const metadata: Metadata = {
  title: 'Shop | Zaira Modesty',
  description: 'Browse abayas by fabric and length, matching hijabs, finishing accessories and ready-to-give gift hampers.',
};

export default async function CollectionsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [products, params] = await Promise.all([getPublishedProducts(), searchParams]);
  const pick = (key: string) => (typeof params[key] === 'string' ? (params[key] as string) : '');
  return <CollectionBrowser products={products} initialKind={pick('kind')} initialQuery={pick('q') || pick('tag')} />;
}
