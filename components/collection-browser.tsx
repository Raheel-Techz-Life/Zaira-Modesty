'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Search, ShoppingBag } from 'lucide-react';
import { useCart } from '@/components/cart-provider';
import type { Product } from '@/lib/products';

const descriptions: Record<string, string> = {
  Chiffon: 'Light, floaty layers for an effortless drape.',
  Modal: 'A soft, fluid favourite for everyday comfort.',
  Satin: 'A subtle sheen for evenings and special occasions.',
  Cotton: 'An easy, breathable option for daily wear.',
  Pashmina: 'A generous, cosy wrap for cooler moments.',
  Accessories: 'Useful finishing touches for a secure, easy style.',
};

export default function CollectionBrowser({ products }: { products: Product[] }) {
  const [selectedCategory, setSelectedCategory] = useState('All pieces');
  const [search, setSearch] = useState('');
  const { count } = useCart();
  const categories = useMemo(
    () => Array.from(new Set(products.map((product) => product.category))),
    [products],
  );
  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory = selectedCategory === 'All pieces' || product.category === selectedCategory;
      const matchesSearch = !query || [
        product.name,
        product.category,
        product.color,
        product.description,
        product.pattern,
        product.fabric,
        ...product.tags,
      ].some((value) => value.toLowerCase().includes(query));
      return matchesCategory && matchesSearch;
    });
  }, [products, search, selectedCategory]);

  return (
    <main className="min-h-screen bg-[#fbf8f3] text-[#342a24]">
      <header className="border-b border-[#e8dfd4] bg-[#fbf8f3] px-5 py-5 sm:px-8">
        <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-4">
          <Link href="/" className="font-serif text-xl tracking-[.16em]">
            ZAIRA <span className="text-[9px] uppercase tracking-[.3em]">Modesty</span>
          </Link>
          <Link href="/checkout" className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[.14em]">
            <ShoppingBag size={15} /> Bag ({count})
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-[1180px] px-5 py-8 sm:px-8 md:py-12">
        <Link href="/" className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[.13em] text-[#786c62]">
          <ArrowLeft size={14} /> Back to Zaira
        </Link>

        <section className="mt-8 border border-[#dfd1c2] bg-[#f1e9de] p-6 sm:p-10 md:p-12">
          <p className="section-kicker">The Zaira edit</p>
          <div className="grid gap-5 md:grid-cols-[1.1fr_.9fr] md:items-end">
            <div>
              <h1 className="font-serif text-4xl leading-tight sm:text-5xl md:text-6xl">Find your kind of piece.</h1>
              <p className="mt-4 max-w-xl text-sm leading-7 text-[#71645a]">
                Explore hijabs by fabric, then add the little accessories that make your everyday style feel complete.
              </p>
            </div>
            <p className="max-w-sm text-xs leading-6 text-[#786c62] md:justify-self-end">
              {products.length ? `${categories.length} collections · ${products.length} pieces` : 'New collections will appear when products are published.'}
            </p>
          </div>
        </section>

        <section aria-labelledby="collection-categories" className="mt-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="section-kicker">{products.length ? 'Browse by type' : 'Coming soon'}</p>
              <h2 id="collection-categories" className="font-serif text-3xl text-[#3d3027]">
                {products.length ? 'Shop collections' : 'Our collection is growing'}
              </h2>
            </div>
            {products.length > 0 && (
              <p className="text-[10px] text-[#8b8179]">Choose a collection to filter the pieces below.</p>
            )}
          </div>

          {products.length > 0 ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <button
              type="button"
              aria-pressed={selectedCategory === 'All pieces'}
              onClick={() => setSelectedCategory('All pieces')}
              className={`min-h-[135px] border p-4 text-left transition sm:p-5 ${
                selectedCategory === 'All pieces'
                  ? 'border-[#765746] bg-[#3a3028] text-white'
                  : 'border-[#e4d8cb] bg-white hover:border-[#c5ab95]'
              }`}
            >
              <span className="text-[9px] uppercase tracking-[.16em] opacity-70">Everything</span>
              <span className="mt-5 block font-serif text-xl sm:text-2xl">All pieces</span>
              <span className="mt-1 block text-[10px] opacity-70">{products.length} available</span>
            </button>
            {categories.map((category) => {
              const quantity = products.filter((product) => product.category === category).length;
              const selected = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setSelectedCategory(category)}
                  className={`min-h-[135px] border p-4 text-left transition sm:p-5 ${
                    selected
                      ? 'border-[#765746] bg-[#e8d9cb]'
                      : 'border-[#e4d8cb] bg-white hover:border-[#c5ab95] hover:bg-[#fcfaf7]'
                  }`}
                >
                  <span className="text-[9px] uppercase tracking-[.16em] text-[#9a6554]">{quantity} {quantity === 1 ? 'piece' : 'pieces'}</span>
                  <span className="mt-4 block font-serif text-xl text-[#3d3027] sm:text-2xl">{category}</span>
                  <span className="mt-1 block text-[10px] leading-4 text-[#786c62]">{descriptions[category] ?? 'Explore this collection.'}</span>
                </button>
              );
            })}
          </div> : (
            <p className="border border-dashed border-[#d8cbbd] bg-white px-6 py-10 text-center text-sm text-[#786c62]">
              We're preparing the first pieces. Please check back soon.
            </p>
          )}
        </section>

        {products.length > 0 && <section aria-labelledby="collection-products" className="mt-14 scroll-mt-8">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="section-kicker">{selectedCategory}</p>
              <h2 id="collection-products" className="font-serif text-3xl text-[#3d3027]">
                {selectedCategory === 'All pieces' ? 'All the pieces' : `Explore ${selectedCategory}`}
              </h2>
            </div>
            <label className="relative block sm:w-[280px]">
              <span className="sr-only">Search all collections</span>
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8a7b6f]" size={15} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search colours, fabrics, tags..."
                className="h-11 w-full border border-[#ded3c7] bg-transparent pl-10 pr-3 text-xs outline-none transition placeholder:text-[#978a7f] focus:border-[#765746]"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {visibleProducts.map((product) => (
              <article key={product.id} className="group min-w-0 overflow-hidden border border-[#e9e0d6] bg-white p-2 transition hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(70,50,35,.09)] sm:p-3">
                <Link href={`/products/${product.slug}`} className="relative block aspect-[.78] overflow-hidden bg-[#eee6dc]" aria-label={`View ${product.name}`}>
                  <img
                    src={product.image}
                    alt={`${product.name} in ${product.color}`}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.04]"
                  />
                  {product.badge && (
                    <span className="absolute left-2.5 top-2.5 bg-[#fbf8f3]/95 px-2.5 py-2 text-[8px] uppercase tracking-[.16em] text-[#57483c] sm:left-3 sm:top-3">
                      {product.badge}
                    </span>
                  )}
                  {!product.inStock && (
                    <span className="absolute inset-x-0 bottom-0 bg-[#332922]/80 py-3 text-center text-[9px] uppercase tracking-[.18em] text-white">
                      Coming soon
                    </span>
                  )}
                </Link>
                <div className="px-1 pb-1 pt-3 sm:px-2 sm:pt-4">
                  <p className="text-[8px] uppercase tracking-[.15em] text-[#a26754]">{product.category} · {product.pattern}</p>
                  <div className="mt-1.5 flex items-start justify-between gap-2">
                    <h3 className="min-w-0 line-clamp-2 font-serif text-[15px] leading-snug text-[#342a24] sm:text-[18px]">
                      <Link href={`/products/${product.slug}`} className="hover:underline">{product.name}</Link>
                    </h3>
                    <span className="shrink-0 pt-0.5 text-[10px] text-[#342a24] sm:text-[11px]">₹{product.price.toLocaleString('en-IN')}</span>
                  </div>
                  <p className="mt-2 text-[9px] text-[#786c62] sm:text-[10px]">{product.color}</p>
                  <p className="mt-1 line-clamp-2 min-h-8 text-[9px] leading-4 text-[#8b8179] sm:min-h-9 sm:text-[10px]">{product.description}</p>
                  <Link href={`/products/${product.slug}`} className="mt-3 inline-flex items-center gap-2 text-[9px] uppercase tracking-[.13em] text-[#765746]">
                    View details <ArrowRight size={12} />
                  </Link>
                </div>
              </article>
            ))}
          </div>

          {visibleProducts.length === 0 && (
            <div className="border border-dashed border-[#d8cbbd] px-6 py-16 text-center">
              <p className="font-serif text-2xl text-[#45382e]">No matches just yet.</p>
              <p className="mt-2 text-sm text-[#786c62]">Try another search or browse every collection.</p>
              <button
                type="button"
                onClick={() => { setSearch(''); setSelectedCategory('All pieces'); }}
                className="mt-5 text-[10px] uppercase tracking-[.16em] text-[#765746] underline underline-offset-4"
              >
                Clear filters
              </button>
            </div>
          )}
        </section>}
      </div>
    </main>
  );
}
