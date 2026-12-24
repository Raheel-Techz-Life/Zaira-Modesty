'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import ProductCard from './product-card';
import { PRODUCT_KINDS, type Product, type ProductKind } from '@/lib/products';

type Sort = 'new' | 'price-asc' | 'price-desc' | 'name';
const HEADINGS: Record<string, { title: string; blurb: string }> = {
  all: { title: 'The full collection', blurb: 'Abayas, matching hijabs, accessories and gift hampers — everything Zaira, in one place.' },
  abaya: { title: 'Abayas', blurb: 'Everyday essentials, open and closed cuts, and occasion pieces — in lengths to fit you.' },
  hijab: { title: 'Hijabs', blurb: 'Matching scarves and stoles to finish your abaya.' },
  accessory: { title: 'Accessories', blurb: 'Undercaps, magnets, pins — the little things that keep everything in place.' },
  hamper: { title: 'Gift hampers', blurb: 'Curated sets, wrapped with love and ready to give.' },
};

export default function CollectionBrowser({ products, initialKind = '', initialQuery = '' }: { products: Product[]; initialKind?: string; initialQuery?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const validKind = PRODUCT_KINDS.some((k) => k.value === initialKind) ? (initialKind as ProductKind) : 'all';
  const [kind, setKind] = useState<'all' | ProductKind>(validKind);
  const [category, setCategory] = useState('');
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState<Sort>('new');
  const [inStockOnly, setInStockOnly] = useState(false);

  useEffect(() => { setKind(validKind); setCategory(''); }, [validKind]);
  useEffect(() => { setQuery(initialQuery); }, [initialQuery]);

  function chooseKind(next: 'all' | ProductKind) {
    setKind(next);
    setCategory('');
    const params = new URLSearchParams();
    if (next !== 'all') params.set('kind', next);
    if (query) params.set('q', query);
    router.replace(`${pathname}${params.size ? `?${params}` : ''}`, { scroll: false });
  }

  const categories = useMemo(() => Array.from(new Set(
    products.filter((p) => kind === 'all' || p.kind === kind).map((p) => p.category),
  )).sort(), [products, kind]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => (
      (kind === 'all' || p.kind === kind)
      && (!category || p.category === category)
      && (!inStockOnly || p.inStock)
      && (!q || [p.name, p.category, p.color, p.description, p.pattern, p.fabric, p.kind, ...p.tags].some((v) => v.toLowerCase().includes(q)))
    ));
    const sorted = [...list];
    if (sort === 'price-asc') sorted.sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') sorted.sort((a, b) => b.price - a.price);
    if (sort === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name));
    return sorted;
  }, [products, kind, category, query, sort, inStockOnly]);

  const heading = HEADINGS[kind];
  const filtersActive = Boolean(category || query || inStockOnly);

  return (
    <main className="container-x pb-10 pt-5 sm:pt-10">
      <header className="relative overflow-hidden rounded-[26px] bg-cream px-6 py-8 sm:rounded-[32px] sm:px-12 sm:py-16">
        <div aria-hidden="true" className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-sand" />
        <div aria-hidden="true" className="absolute -bottom-24 right-40 h-48 w-48 rounded-full bg-clay-soft/20" />
        <div className="relative">
          <p className="eyebrow">Shop · {visible.length} {visible.length === 1 ? 'piece' : 'pieces'}</p>
          <h1 key={kind} className="h-display mt-2 animate-fade-up text-[40px] sm:mt-3 sm:text-[68px]">{heading.title}</h1>
          <p className="mt-2 max-w-lg text-[14px] leading-6 text-cocoa-soft sm:mt-3 sm:text-[15.5px] sm:leading-7">{heading.blurb}</p>
        </div>
      </header>

      <div className="z-20 -mx-5 mt-4 sm:sticky border-b border-line bg-ivory/90 px-5 py-3 backdrop-blur-xl sm:top-[68px] sm:-mx-8 sm:mt-6 sm:px-8 sm:py-4 lg:-mx-10 lg:px-10">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0">
            {[{ value: 'all' as const, plural: 'All' }, ...PRODUCT_KINDS].map((k) => (
              <button key={k.value} type="button" onClick={() => chooseKind(k.value)} className={`chip ${kind === k.value ? 'chip-active' : ''}`}>
                {k.plural}
                <span className={`text-[11px] ${kind === k.value ? 'text-ivory/60' : 'text-muted'}`}>{k.value === 'all' ? products.length : products.filter((p) => p.kind === k.value).length}</span>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-[1fr_auto] items-center gap-2 sm:flex sm:flex-wrap">
            <label className="relative col-span-2 sm:col-span-1">
              <span className="sr-only">Search</span>
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search colour, fabric…" className="h-10 w-full rounded-full border border-line bg-white pl-9 pr-8 text-[16px] outline-none focus:border-clay sm:w-56 sm:text-[13px]" />
              {query && <button type="button" onClick={() => setQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted" aria-label="Clear search"><X size={14} /></button>}
            </label>
            <label className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-white px-3.5 text-[13px] text-cocoa-soft">
              <SlidersHorizontal size={14} />
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="bg-transparent outline-none" aria-label="Sort">
                <option value="new">Newest</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="name">Name A–Z</option>
              </select>
            </label>
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-3.5 text-[13px] text-cocoa-soft">
              <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} className="accent-clay" /> In stock
            </label>
          </div>
        </div>
        {categories.length > 1 && (
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            <button type="button" onClick={() => setCategory('')} className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[12.5px] transition ${!category ? 'bg-clay text-white' : 'bg-cream text-cocoa-soft hover:bg-sand'}`}>All {kind === 'all' ? 'categories' : HEADINGS[kind].title.toLowerCase()}</button>
            {categories.map((c) => (
              <button key={c} type="button" onClick={() => setCategory(c === category ? '' : c)} className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[12.5px] transition ${category === c ? 'bg-clay text-white' : 'bg-cream text-cocoa-soft hover:bg-sand'}`}>{c}</button>
            ))}
          </div>
        )}
      </div>

      {visible.length > 0 ? (
        <div key={`${kind}-${category}-${sort}`} className="mt-6 grid animate-fade-in grid-cols-2 gap-x-3 gap-y-8 sm:mt-10 sm:gap-x-4 sm:gap-y-12 md:grid-cols-3 lg:grid-cols-4">
          {visible.map((product, i) => <ProductCard key={product.id} product={product} priority={i < 4} />)}
        </div>
      ) : (
        <div className="mt-10 flex flex-col items-center rounded-[28px] border border-dashed border-taupe/60 px-6 py-24 text-center">
          <p className="font-serif text-[32px]">{products.length ? 'No matches' : 'New pieces are on their way'}</p>
          <p className="mt-2 text-[14px] text-muted">{products.length ? 'Try a different search or category.' : 'Published products will appear here.'}</p>
          {filtersActive && <button type="button" onClick={() => { setCategory(''); setQuery(''); setInStockOnly(false); }} className="btn-outline mt-6">Clear filters</button>}
        </div>
      )}
    </main>
  );
}
