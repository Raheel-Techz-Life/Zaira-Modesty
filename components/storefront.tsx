'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowRight, Check, Droplets, Instagram, Menu, Minus, Plus, Search, ShoppingBag, Sparkles, Star, UserRound, X } from 'lucide-react';
import Link from 'next/link';
import { useCart } from '@/components/cart-provider';
import type { CommunityImageReview } from '@/lib/review-shared';
import type { Product } from '@/lib/products';
import type { StorefrontContent } from '@/lib/storefront-content';

const money = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;
export default function Storefront({
  content,
  products,
  communityReviews,
  reviewsEnabled,
  isOwner,
  initialSearch = '',
}: {
  content: StorefrontContent;
  products: Product[];
  communityReviews: CommunityImageReview[];
  reviewsEnabled: boolean;
  isOwner: boolean;
  initialSearch?: string;
}) {
  const { items: cart, count: itemCount, subtotal, addItem, removeItem, setQuantity, storageError } = useCart();
  const [bagOpen, setBagOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState(initialSearch);
  const [notice, setNotice] = useState('');
  const collectionCount = new Set(products.map((product) => product.category)).size;

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    const matches = products.filter((product) => !query || [
      product.name, product.color, product.category, product.description,
      product.pattern, product.fabric, ...product.tags,
    ].some((value) => value.toLowerCase().includes(query)));
    return query ? matches : matches.slice(0, 4);
  }, [products, search]);

  useEffect(() => {
    if (!bagOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setBagOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [bagOpen]);

  function addToBag(product: Product) {
    addItem(product);
    setNotice(`${product.name} added to your bag.`);
    setBagOpen(true);
  }

  function changeQuantity(id: string, qty: number, delta: number) {
    if (qty + delta < 1) removeItem(id);
    else setQuantity(id, qty + delta);
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  function focusSearch() {
    document.getElementById('search')?.focus();
    document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <main>
      <div className="flex items-center justify-center gap-2 border-b border-[#a88368] bg-[#332922] px-4 py-2.5 text-center text-[9px] uppercase tracking-[.19em] text-[#f8f2e9] sm:gap-3 sm:text-[10px]">
        <Sparkles aria-hidden="true" className="shrink-0 text-[#d6b79c]" size={11} strokeWidth={1.4} />
        <span>{content.announcement}</span>
        <Sparkles aria-hidden="true" className="shrink-0 text-[#d6b79c]" size={11} strokeWidth={1.4} />
      </div>

      <header className="sticky top-0 z-30 border-b border-[#e8dfd4] bg-[linear-gradient(110deg,rgba(251,248,243,.98),rgba(255,253,249,.97)_48%,rgba(248,242,234,.98))] shadow-[0_8px_24px_rgba(70,50,35,.05)] backdrop-blur-md">
        <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 md:px-10 lg:h-[92px] lg:pl-16 lg:pr-5 xl:grid xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] xl:gap-4 xl:pr-16">
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-start xl:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={21} strokeWidth={1.5} /> : <Menu size={21} strokeWidth={1.5} />}
          </button>

          <nav aria-label="Main navigation" className="order-1 hidden flex-1 items-center justify-between gap-4 xl:col-start-1 xl:row-start-1 xl:flex xl:mr-10 xl:w-max xl:flex-none xl:justify-start xl:justify-self-end xl:gap-3">
            <Link className="nav-link nav-link-featured whitespace-nowrap lg:text-[13px] lg:tracking-[.18em] xl:px-2 xl:py-2 xl:text-[10px] xl:tracking-[.06em]" href="/collections">
              Shop all <ArrowRight aria-hidden="true" size={12} strokeWidth={1.6} />
            </Link>
            <Link className="nav-link whitespace-nowrap lg:text-[13px] lg:tracking-[.18em] xl:text-[10px] xl:tracking-[.06em]" href="/collections">Collections</Link>
            <a className="nav-link whitespace-nowrap lg:text-[13px] lg:tracking-[.18em] xl:text-[10px] xl:tracking-[.06em]" href="#community">Customer looks</a>
            <a className="nav-link whitespace-nowrap lg:text-[13px] lg:tracking-[.18em] xl:text-[10px] xl:tracking-[.06em]" href="#story">Our story</a>
          </nav>

          <a href="#top" aria-label="Zaira Modesty home" className="absolute left-1/2 order-3 -translate-x-1/2 text-center xl:static xl:col-start-2 xl:row-start-1 xl:ml-0 xl:translate-x-0 xl:justify-self-center">
            <span className="relative block font-serif text-[23px] leading-none tracking-[.14em] sm:text-[25px] sm:tracking-[.18em] lg:text-[35px]">
              ZAIRA
              <Sparkles aria-hidden="true" className="absolute -right-3 -top-1 text-[#a26754] lg:-right-4 lg:-top-0.5" size={12} strokeWidth={1.5} />
            </span>
            <span className="mx-auto mt-1.5 flex items-center justify-center gap-2 text-[8px] uppercase tracking-[.52em] lg:mt-2 lg:text-[9px]">
              <span aria-hidden="true" className="h-px w-2.5 bg-[#b89373] lg:w-5" />
              <span>Modesty</span>
              <span aria-hidden="true" className="h-px w-2.5 bg-[#b89373] lg:w-5" />
            </span>
          </a>

          <div className="ml-auto order-2 flex items-center gap-1 max-[560px]:gap-0 lg:ml-5 xl:col-start-3 xl:row-start-1 xl:ml-0 xl:justify-self-end">
            <button type="button" className="icon-button max-[560px]:hidden xl:hidden" aria-label="Search collection" onClick={focusSearch}>
              <Search size={19} strokeWidth={1.5} />
            </button>
            <a
              href={content.instagramUrl || 'https://www.instagram.com/zaira_modesty_/'}
              target="_blank"
              rel="noreferrer"
              className="icon-button rounded-full border border-[#e4d8cb] bg-white/70 transition-colors hover:border-[#c6a58e] hover:bg-white max-[430px]:h-9 max-[430px]:w-9 max-[360px]:h-8 max-[360px]:w-8"
              aria-label="Zaira Modesty on Instagram"
              title="Instagram"
            >
              <Instagram size={18} strokeWidth={1.6} />
            </a>
            <Link
              href="#care"
              className="icon-button rounded-full border border-[#e4d8cb] bg-white/70 transition-colors hover:border-[#c6a58e] hover:bg-white max-[430px]:h-9 max-[430px]:w-9 max-[360px]:h-8 max-[360px]:w-8"
              aria-label="Hijab care"
              title="Hijab care"
            >
              <Droplets size={19} strokeWidth={1.5} />
            </Link>
            <Link
              href={isOwner ? '/admin' : '/login'}
              className="icon-button rounded-full border border-[#e4d8cb] bg-white/70 transition-colors hover:border-[#c6a58e] hover:bg-white max-[430px]:h-9 max-[430px]:w-9 max-[360px]:h-8 max-[360px]:w-8"
              aria-label={isOwner ? 'Owner dashboard' : 'Owner sign in'}
              title={isOwner ? 'Owner dashboard' : 'Owner sign in'}
            >
              <UserRound size={18} strokeWidth={1.5} />
            </Link>
            <button
              type="button"
              className="icon-button relative rounded-full border border-[#e4d8cb] bg-white/70 transition-colors hover:border-[#c6a58e] hover:bg-white max-[430px]:h-9 max-[430px]:w-9 max-[360px]:h-8 max-[360px]:w-8"
              aria-label={`Shopping bag, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}
              onClick={() => setBagOpen(true)}
            >
              <ShoppingBag size={19} strokeWidth={1.5} />
              {itemCount > 0 && (
                <span className="absolute right-0 top-0 flex h-4 min-w-4 -translate-y-1/4 translate-x-1/4 items-center justify-center rounded-full bg-[#a85f4b] px-1 text-[9px] text-white">
                  {itemCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav aria-label="Mobile navigation" className="border-t border-[#e8dfd4] bg-[#fbf8f3] px-6 py-5 xl:hidden">
            <div className="mx-auto flex max-w-[1440px] flex-col gap-5">
              <Link className="nav-link" href="/collections" onClick={closeMenu}>Shop all</Link>
              <Link className="nav-link" href="/collections" onClick={closeMenu}>Collections</Link>
              <a className="nav-link" href="#community" onClick={closeMenu}>Customer looks</a>
              <a className="nav-link" href="#story" onClick={closeMenu}>Our story</a>
              <Link className="nav-link border-t border-[#e8dfd4] pt-4" href={isOwner ? '/admin' : '/login'} onClick={closeMenu}>
                {isOwner ? 'Owner dashboard' : 'Owner sign in'}
              </Link>
            </div>
          </nav>
        )}
      </header>

      <section id="top" className="bg-[#f1e9de] px-5 py-12 sm:px-8 sm:py-16 md:py-24">
        <div className="mx-auto grid max-w-[1180px] gap-10 md:grid-cols-[1fr_360px] md:items-center md:gap-14">
          <div className="max-w-[700px]">
            <p className="mb-5 flex items-center gap-2 text-[9px] uppercase tracking-[.19em] text-[#8b6754] sm:mb-6 sm:text-[10px] sm:tracking-[.25em]">
              <Sparkles size={13} strokeWidth={1.5} /> {content.heroEyebrow}
            </p>
            <h1 className="font-serif text-[42px] leading-[1.04] text-[#342a24] sm:text-[54px] md:text-6xl lg:text-[76px]">
              {content.heroTitle}<br />
              <i className="font-normal text-[#9a6554]">{content.heroAccent}</i>
            </h1>
            <p className="mt-6 max-w-[520px] text-[14px] leading-7 text-[#71645a] sm:text-[15px]">
              {content.heroBody}
            </p>
            <div className="mt-7 flex flex-col items-stretch gap-4 sm:mt-8 md:flex-row md:items-center md:gap-5">
              <Link href="/collections" className="button-primary w-full max-w-[360px] justify-between md:w-auto md:max-w-none">
                {content.heroCta} <ArrowRight size={15} strokeWidth={1.6} />
              </Link>
              <a href="#story" className="self-start text-[10px] uppercase tracking-[.17em] text-[#594a40] underline decoration-[#b79c87] underline-offset-4 md:self-auto">
                Get to know Zaira
              </a>
            </div>
          </div>
          <aside className="relative min-h-[170px] overflow-hidden border border-[#d6c3b1] bg-[#e8d9cb] p-4 sm:min-h-[205px] sm:p-5 md:min-h-[340px] md:p-7">
            <div aria-hidden="true" className="absolute -right-8 -top-10 h-40 w-40 rotate-[18deg] rounded-[45%_55%_60%_40%] bg-[#c6a58e] sm:h-52 sm:w-52 md:-right-10 md:-top-14 md:h-72 md:w-72" />
            <div aria-hidden="true" className="absolute -bottom-20 -left-10 h-40 w-40 rotate-[-22deg] rounded-[58%_42%_36%_64%] bg-[#9a6554]/75 sm:h-52 sm:w-52 md:-bottom-24 md:-left-12 md:h-72 md:w-72" />
            <div aria-hidden="true" className="absolute left-[32%] top-[24%] h-28 w-32 rotate-[-12deg] rounded-[52%_48%_63%_37%] bg-[#f2e8dd]/80 shadow-inner sm:h-36 sm:w-40 md:h-48 md:w-52" />
            <div className="absolute inset-3 border border-white/45 sm:inset-4" />
            <div className="absolute inset-x-5 bottom-5 z-10 flex items-end justify-between gap-4 sm:inset-x-7 sm:bottom-7">
              <div className="max-w-[200px] bg-[#fbf8f3]/95 p-4 shadow-sm sm:max-w-[260px] sm:p-5">
                <p className="text-[8px] uppercase tracking-[.2em] text-[#9a6554]">The everyday edit</p>
                <p className="mt-2 font-serif text-[19px] leading-tight text-[#3d3027] sm:text-[22px]">Thoughtful texture.<br />Your own way.</p>
                <Link href="/collections" className="mt-3 inline-flex items-center gap-2 text-[8px] uppercase tracking-[.13em] text-[#594a40]">
                  Browse collections <ArrowDown size={12} />
                </Link>
              </div>
              <div className="mb-1 hidden items-center gap-1.5 sm:flex" aria-label="Zaira fabric colour palette">
                {['#f5eee5', '#c6a58e', '#9a6554', '#718386'].map((colour) => (
                  <span key={colour} className="h-3 w-3 rounded-full border border-white/80" style={{ backgroundColor: colour }} />
                ))}
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section aria-label="What makes Zaira special" className="border-b border-[#e9e0d6] bg-[#fbf8f3] px-5 py-6">
        <div className="mx-auto grid max-w-6xl gap-5 text-center sm:grid-cols-3 sm:gap-8">
          <p className="trust-item"><span>01</span> Fabrics picked for comfort</p>
          <p className="trust-item"><span>02</span> Colours made to mix and match</p>
          <p className="trust-item"><span>03</span> Little details, lots of care</p>
        </div>
      </section>

      {content.sections.collection && <section id="collections" className="scroll-mt-24 bg-[#f0e9df] px-5 py-16 sm:px-8 md:py-20">
        <div className="mx-auto grid max-w-[1180px] gap-8 border border-[#dfd1c2] bg-[#fbf8f3] p-6 sm:p-9 md:grid-cols-[1.1fr_.9fr] md:items-center md:p-12">
          <div>
            <p className="section-kicker">{content.collectionKicker}</p>
            <h2 className="section-heading max-w-xl">{content.collectionHeading}</h2>
            <p className="mt-4 max-w-lg text-sm leading-7 text-[#786c62]">{content.collectionIntro}</p>
            <Link href="/collections" className="button-primary mt-6 inline-flex">
              Browse {collectionCount > 0 ? `${collectionCount} collections` : 'collections'} <ArrowRight size={15} />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="border border-[#e7dcd1] bg-[#f6f0e8] p-5 sm:p-6">
              <p className="text-[9px] uppercase tracking-[.18em] text-[#9a6554]">For your drape</p>
              <p className="mt-3 font-serif text-xl text-[#3d3027] sm:text-2xl">Hijabs & wraps</p>
              <p className="mt-2 text-[11px] leading-5 text-[#786c62]">Comfortable fabrics for everyday and occasion.</p>
            </div>
            <div className="border border-[#e7dcd1] bg-[#eee5da] p-5 sm:p-6">
              <p className="text-[9px] uppercase tracking-[.18em] text-[#9a6554]">The finishing touch</p>
              <p className="mt-3 font-serif text-xl text-[#3d3027] sm:text-2xl">Accessories</p>
              <p className="mt-2 text-[11px] leading-5 text-[#786c62]">Useful little extras for a secure, easy style.</p>
            </div>
          </div>
        </div>
      </section>}

      <section id="shop" className="scroll-mt-24 bg-[#fbf8f3] px-5 py-20 sm:px-8 md:py-28">
        <div className="mx-auto max-w-[1320px]">
          <div className="mb-9 flex flex-col gap-7 lg:mb-12 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="section-kicker">A thoughtful edit</p>
              <h2 className="section-heading">A few pieces to love</h2>
              <p className="mt-3 text-sm text-[#786c62]">Explore the full range of hijabs and accessories in our collections.</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <label className="relative block sm:w-[220px]">
                <span className="sr-only">Search products</span>
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8a7b6f]" size={15} />
                <input
                  id="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search colours, fabrics..."
                  className="h-11 w-full border border-[#ded3c7] bg-transparent pl-10 pr-3 text-xs outline-none transition placeholder:text-[#978a7f] focus:border-[#765746]"
                />
              </label>
              <Link href="/collections" className="inline-flex h-11 items-center justify-center gap-2 border border-[#ded3c7] px-4 text-[9px] uppercase tracking-[.13em] text-[#594a40] hover:border-[#766252]">
                View all pieces <ArrowRight size={13} />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
            {visibleProducts.map((product) => (
              <article key={product.id} className="group min-w-0 overflow-hidden border border-[#e9e0d6] bg-white p-2 transition hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(70,50,35,.09)] sm:p-3">
                <div className="relative aspect-[.78] overflow-hidden bg-[#eee6dc]">
                  <Link href={`/products/${product.slug}`} aria-label={`View ${product.name}`} className="absolute inset-0 block">
                    <img
                      src={product.image}
                      alt={`${product.name} in ${product.color}`}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.06]"
                    />
                  </Link>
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
                  <button
                    type="button"
                    disabled={!product.inStock}
                    onClick={() => addToBag(product)}
                    className="absolute bottom-2 left-2 right-2 flex items-center justify-center gap-2 bg-[#fbf8f3]/95 py-3 text-[8px] uppercase tracking-[.14em] text-[#352b25] shadow-sm transition hover:bg-[#352b25] hover:text-white disabled:cursor-not-allowed disabled:opacity-70 sm:bottom-3 sm:left-3 sm:right-3 sm:py-3.5 sm:text-[9px] md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100"
                  >
                    <Plus size={13} strokeWidth={1.6} /> Add to bag
                  </button>
                </div>
                <div className="px-1 pb-1 pt-3 sm:px-2 sm:pt-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[8px] uppercase tracking-[.15em] text-[#a26754]">{product.category} · {product.pattern}</p>
                      <h3 className="mt-1.5 min-h-[2.75em] line-clamp-2 font-serif text-[15px] leading-snug text-[#342a24] sm:text-[18px]"><Link href={`/products/${product.slug}`} className="hover:underline">{product.name}</Link></h3>
                    </div>
                    <div className="shrink-0 pt-0.5 text-right">
                      <p className="whitespace-nowrap text-[10px] text-[#342a24] sm:text-[11px]">{money(product.price)}</p>
                      {product.compareAt && <p className="mt-1 whitespace-nowrap text-[9px] text-[#93867a] line-through">{money(product.compareAt)}</p>}
                    </div>
                  </div>
                  <p className="mt-2 text-[9px] text-[#786c62] sm:text-[10px]">{product.color}</p>
                  <p className="mt-1 line-clamp-2 min-h-8 text-[9px] leading-4 text-[#8b8179] sm:min-h-9 sm:text-[10px]">{product.description}</p>
                  {product.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {product.tags.slice(0, 2).map((tag) => (
                        <Link key={tag} href={`/?tag=${encodeURIComponent(tag)}`} className="bg-[#f5f0ea] px-1.5 py-1 text-[8px] text-[#786c62] hover:text-[#a26754]">
                          #{tag}
                        </Link>
                      ))}
                    </div>
                  )}
                  </div>
              </article>
            ))}
          </div>

          {visibleProducts.length === 0 && (
            <div className="border border-dashed border-[#d8cbbd] px-6 py-16 text-center">
              <p className="font-serif text-2xl text-[#45382e]">{products.length === 0 ? 'New pieces are being prepared.' : 'No matches just yet.'}</p>
              <p className="mt-2 text-sm text-[#786c62]">{products.length === 0 ? 'Published products will appear here when the collection is ready.' : 'Try another colour or fabric.'}</p>
              {products.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="mt-5 text-[10px] uppercase tracking-[.16em] text-[#765746] underline underline-offset-4"
                >
                  Clear filters
                </button>
              )}
            </div>
          )}

          <p className="mt-10 text-center text-[10px] leading-5 text-[#8a7d71]">
            {products.length === 0 ? 'The collection will be updated as products are published.' : 'Check each product page for its materials, fit and care information.'}
          </p>
        </div>
      </section>

      <section id="community" className="scroll-mt-24 bg-[#f7f2eb] px-5 py-16 sm:px-8 md:py-20">
        <div className="mx-auto max-w-[1180px]">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="section-kicker">Seen in the community</p>
              <h2 className="section-heading">Customer photo reviews</h2>
            </div>
            <p className="max-w-md text-xs leading-6 text-[#786c62]">
              Real customer photos, shared with permission. Image reviews only—no written comments.
            </p>
          </div>

          {communityReviews.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              {communityReviews.map((review) => (
                <Link
                  key={review.id}
                  href={`/products/${review.productSlug}#customer-photo-reviews`}
                  className="group relative aspect-[.82] overflow-hidden border border-[#e3d8cd] bg-[#e8dfd4]"
                  aria-label={`${review.productName} customer photo review, rated ${review.rating} out of 5`}
                >
                  <img
                    src={review.imageUrl}
                    alt={`Customer photo shared for ${review.productName}`}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                  />
                  <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-[#211a16]/80 to-transparent px-3 pb-3 pt-10 text-white">
                    <span className="text-[9px] uppercase tracking-[.12em]">{review.productName}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-[10px]" aria-hidden="true">
                      <Star size={11} fill="currentColor" /> {review.rating}/5
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="relative overflow-hidden border border-[#ded2c6] bg-[#f1e9de] px-6 py-8 sm:px-9 sm:py-10">
              <span aria-hidden="true" className="absolute -right-8 -top-12 h-36 w-36 rounded-full bg-[#c6a58e]/35" />
              <span aria-hidden="true" className="absolute -bottom-16 right-24 h-28 w-28 rounded-full bg-[#9a6554]/15" />
              <div className="relative z-10 max-w-2xl">
                <p className="text-[9px] uppercase tracking-[.2em] text-[#9a6554]">Real photos, approved with care</p>
                <h3 className="mt-3 font-serif text-2xl text-[#342a24] sm:text-3xl">Your photo could be the first.</h3>
                <p className="mt-3 text-xs leading-6 text-[#786c62]">
                  Customer photos will appear here after they are shared and approved. You can also find the photo-review section on every product page.
                </p>
                {products[0] ? (
                  <Link href={`/products/${products[0].slug}#customer-photo-reviews`} className="mt-5 inline-flex items-center gap-2 text-[9px] uppercase tracking-[.15em] text-[#765746] underline decoration-[#b79c87] underline-offset-4">
                    {reviewsEnabled ? 'Share your look' : 'See a product page'} <ArrowRight size={13} />
                  </Link>
                ) : (
                  <a href="#shop" className="mt-5 inline-flex items-center gap-2 text-[9px] uppercase tracking-[.15em] text-[#765746] underline decoration-[#b79c87] underline-offset-4">
                    Explore the collection <ArrowRight size={13} />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {content.sections.style && <section className="bg-[#3a3028] px-5 py-16 text-[#f8f2e9] sm:px-8 md:py-20">
        <div className="mx-auto grid max-w-[1180px] gap-10 md:grid-cols-[.9fr_1.1fr] md:items-center md:gap-16">
          <div>
            <p className="text-[9px] uppercase tracking-[.23em] text-[#d3ad93]">The little details</p>
            <h2 className="mt-4 max-w-[470px] font-serif text-[36px] leading-[1.12] sm:text-[46px]">{content.styleHeading}</h2>
            <p className="mt-5 max-w-[460px] text-[13px] leading-7 text-white/70">
              {content.styleBody}
            </p>
            <Link href="/collections" className="mt-7 inline-flex items-center gap-3 border-b border-[#c2a48c] pb-2 text-[9px] uppercase tracking-[.17em] text-white">
              Explore hijabs & accessories <ArrowRight size={14} />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="aspect-[.8] overflow-hidden border border-white/35 bg-[#786858]">
              <img src="/images/pexels-beige-hijab.jpg" alt="Soft taupe hijab styled with a long neutral layer" loading="lazy" className="h-full w-full object-cover" />
            </div>
            <div className="aspect-[.8] overflow-hidden border border-white/35 bg-[#786858] md:mt-12">
              <img src="/images/hijab-striped-model.jpg" alt="Cream hijab wrapped smoothly around the head and neck" loading="lazy" className="h-full w-full object-cover object-[center_30%] md:object-center" />
            </div>
          </div>
        </div>
      </section>}

      {content.sections.story && <section id="story" className="scroll-mt-20 bg-[#eee6dc] px-5 py-16 sm:px-8 md:py-24">
        <div className="mx-auto grid max-w-[1180px] items-center gap-10 md:grid-cols-[.95fr_1.05fr] md:gap-16">
          <div className="relative mx-auto w-full max-w-[500px]">
            <span aria-hidden="true" className="absolute -left-3 -top-3 h-16 w-16 bg-[#c6a58e]/70 sm:h-20 sm:w-20" />
            <div className="relative aspect-[.94] overflow-hidden border border-white/60 bg-[#d7c6b5]">
              <img
                src={content.storyImage}
                alt="Woman in a warm brown hijab wrapped around her head and neck"
                loading="lazy"
                className="h-full w-full object-cover object-center"
              />
            </div>
            <span className="absolute -bottom-4 -right-3 bg-[#fbf8f3] px-4 py-3 font-serif text-[14px] italic text-[#765746] sm:right-5">
              Made for your kind of beautiful
            </span>
          </div>
          <div className="max-w-[500px] py-5 md:py-0">
            <p className="section-kicker">{content.storyKicker}</p>
            <h2 className="section-heading max-w-[490px]">{content.storyHeading}</h2>
            <p className="mt-5 text-[14px] leading-7 text-[#71645a]">
              {content.storyBody}
            </p>
            <p className="mt-4 text-[14px] leading-7 text-[#71645a]">
              {content.storySecondBody}
            </p>
            <Link href="/collections" className="mt-8 inline-flex items-center gap-3 border-b border-[#9d7e69] pb-2 text-[10px] uppercase tracking-[.17em] text-[#483a30]">
              Find a piece that feels like you <ArrowRight size={14} strokeWidth={1.5} />
            </Link>
          </div>
        </div>
      </section>}

      {content.sections.care && <section id="care" className="scroll-mt-20 bg-[#fbf8f3] px-5 py-20 sm:px-8 md:py-24">
        <div className="mx-auto max-w-[1120px]">
          <div className="mx-auto mb-10 max-w-xl text-center">
            <p className="section-kicker">{content.careKicker}</p>
            <h2 className="section-heading">{content.careHeading}</h2>
            <p className="mt-3 text-sm leading-6 text-[#786c62]">{content.careIntro}</p>
          </div>
          <div className="grid gap-px bg-[#e6ddd2] sm:grid-cols-3">
            <div className="border-t-2 border-[#c6a58e] bg-[#f6f1ea] px-6 py-7 text-center">
              <span className="care-number">01</span>
              <h3 className="mt-3 font-serif text-[19px] text-[#3d3027]">Wash gently</h3>
              <p className="mx-auto mt-2 max-w-[230px] text-xs leading-5 text-[#786c62]">Use cool water and a mild detergent for delicate fabrics.</p>
            </div>
            <div className="border-t-2 border-[#9a6554] bg-[#f6f1ea] px-6 py-7 text-center">
              <span className="care-number">02</span>
              <h3 className="mt-3 font-serif text-[19px] text-[#3d3027]">Let it air-dry</h3>
              <p className="mx-auto mt-2 max-w-[230px] text-xs leading-5 text-[#786c62]">Skip harsh wringing and keep fabrics out of strong direct sun.</p>
            </div>
            <div className="border-t-2 border-[#718386] bg-[#f6f1ea] px-6 py-7 text-center">
              <span className="care-number">03</span>
              <h3 className="mt-3 font-serif text-[19px] text-[#3d3027]">Follow the label</h3>
              <p className="mx-auto mt-2 max-w-[230px] text-xs leading-5 text-[#786c62]">Fabric blends vary, so check the care instructions on each piece.</p>
            </div>
          </div>
        </div>
      </section>}

      {content.sections.faq && <section id="questions" className="scroll-mt-20 border-t border-[#e9e0d6] bg-[#f0e9df] px-5 py-16 sm:px-8 md:py-20">
        <div className="mx-auto grid max-w-[1120px] gap-8 md:grid-cols-[.75fr_1.25fr] md:gap-16">
          <div>
            <p className="section-kicker">{content.faqKicker}</p>
            <h2 className="section-heading">{content.faqHeading}</h2>
            <p className="mt-4 max-w-sm text-sm leading-6 text-[#786c62]">{content.faqIntro}</p>
          </div>
          <div className="divide-y divide-[#d9cdbf] border-y border-[#d9cdbf]">
            <details className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-5 text-[13px] text-[#3d3027]">
                How do I choose between the fabrics?
                <Plus className="shrink-0 transition group-open:rotate-45" size={16} strokeWidth={1.5} />
              </summary>
              <p className="mt-3 max-w-[580px] pr-8 text-xs leading-6 text-[#786c62]">Chiffon feels light and floaty, modal has a soft drape, satin brings a gentle sheen, cotton is an easy everyday option, and pashmina offers a more generous wrap. Check each product label for its exact fabric and care details.</p>
            </details>
            <details className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-5 text-[13px] text-[#3d3027]">
                How should I care for my hijab?
                <Plus className="shrink-0 transition group-open:rotate-45" size={16} strokeWidth={1.5} />
              </summary>
              <p className="mt-3 max-w-[580px] pr-8 text-xs leading-6 text-[#786c62]">Care depends on the fabric. As a gentle starting point, hand wash in cool water, avoid harsh wringing, and air-dry away from direct sunlight. Always follow the care label on your piece.</p>
            </details>
            <details className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-5 text-[13px] text-[#3d3027]">
                Can I check out online right now?
                <Plus className="shrink-0 transition group-open:rotate-45" size={16} strokeWidth={1.5} />
              </summary>
              <p className="mt-3 max-w-[580px] pr-8 text-xs leading-6 text-[#786c62]">Online orders will appear here once products are published and checkout has been configured.</p>
            </details>
          </div>
        </div>
      </section>}

      <footer className="bg-[#332922] px-6 py-12 text-[#f7f0e8] sm:px-8 md:py-16">
        <div className="mx-auto grid max-w-[1320px] gap-10 sm:grid-cols-2 md:grid-cols-[1.4fr_.8fr_.8fr]">
          <div>
            <a href="#top" className="inline-block">
              <span className="block font-serif text-[28px] tracking-[.16em]">ZAIRA</span>
              <span className="mt-1 block text-[8px] uppercase tracking-[.52em]">Modesty</span>
            </a>
            <p className="mt-5 max-w-[300px] text-xs leading-6 text-white/65">
              {content.footerTagline}
            </p>
          </div>
          <div>
            <p className="footer-heading">Explore</p>
            <div className="mt-5 space-y-3 text-xs text-white/65">
              <Link className="footer-link block" href="/collections">Shop all collections</Link>
              <Link className="footer-link block" href="/collections">Hijabs & accessories</Link>
              <a className="footer-link block" href="#community">Customer photo reviews</a>
              <a className="footer-link block" href="#story">Our story</a>
              <a className="footer-link block" href="#care">Hijab care</a>
              <a className="footer-link block" href="#questions">FAQs</a>
            </div>
          </div>
          <div>
            <p className="footer-heading">Stay in the know</p>
            <p className="mt-5 text-xs leading-6 text-white/65">Follow along for new colours, styling inspiration and little moments from Zaira.</p>
            {content.instagramUrl && (
              <a className="mt-4 inline-block border-b border-white/40 pb-1 text-xs text-white/85 transition hover:border-white" href={content.instagramUrl} target="_blank" rel="noreferrer">
                Find us on Instagram ↗
              </a>
            )}
            {isOwner && (
              <Link className="ml-4 inline-block border-b border-white/40 pb-1 text-xs text-white/65 transition hover:text-white" href="/admin">
                Owner dashboard
              </Link>
            )}
            {!isOwner && (
              <Link className="mt-4 inline-block border-b border-white/40 pb-1 text-xs text-white/65 transition hover:text-white" href="/login">
                Owner sign in with Google
              </Link>
            )}
          </div>
        </div>
        <div className="mx-auto mt-12 max-w-[1320px] border-t border-white/15 pt-5 text-[9px] uppercase tracking-[.13em] text-white/45">
          © {new Date().getFullYear()} Zaira Modesty. All rights reserved.
        </div>
      </footer>

      {bagOpen && (
        <div className="fixed inset-0 z-50">
          <button type="button" aria-label="Close shopping bag" onClick={() => setBagOpen(false)} className="absolute inset-0 bg-[#201914]/50" />
          <aside role="dialog" aria-modal="true" aria-labelledby="bag-title" className="absolute right-0 top-0 flex h-full w-full max-w-[440px] flex-col bg-[#fbf8f3] p-5 shadow-2xl sm:p-7">
            <div className="flex items-center justify-between border-b border-[#e5dbd2] pb-5">
              <div>
                <p id="bag-title" className="font-serif text-[26px] text-[#342a24]">Your bag</p>
                <p className="mt-1 text-[10px] text-[#786c62]">{itemCount} {itemCount === 1 ? 'piece' : 'pieces'}</p>
              </div>
              <button type="button" aria-label="Close bag" onClick={() => setBagOpen(false)} className="icon-button"><X size={20} strokeWidth={1.5} /></button>
            </div>
            {notice && <p role="status" className="mt-4 flex items-center gap-2 text-xs text-[#617052]"><Check size={14} />{notice}</p>}
            {storageError && <p role="alert" className="mt-3 text-xs leading-5 text-[#8d3f32]">{storageError}</p>}
            <div className="flex-1 overflow-auto py-5">
              {cart.length === 0 ? (
                <div className="py-16 text-center">
                  <ShoppingBag className="mx-auto text-[#ad9c8b]" size={25} strokeWidth={1.4} />
                  <p className="mt-4 font-serif text-xl text-[#45382e]">Your bag is waiting.</p>
                  <p className="mt-2 text-xs text-[#786c62]">Find a piece that feels like you.</p>
                  <button type="button" onClick={() => setBagOpen(false)} className="mt-5 text-[10px] uppercase tracking-[.16em] text-[#765746] underline underline-offset-4">Explore the collection</button>
                </div>
              ) : (
                cart.map((item) => {
                  const product = item.product;
                  return (
                    <div key={item.id} className="mb-5 flex gap-4">
                      <img src={product.image} alt="" className="h-28 w-[82px] object-cover" />
                      <div className="flex flex-1 flex-col">
                        <Link href={`/products/${product.slug}`} onClick={() => setBagOpen(false)} className="font-serif text-[18px] text-[#342a24]">{product.name}</Link>
                        <p className="mt-1 text-xs text-[#786c62]">{product.color} · {product.category}</p>
                        <p className="mt-2 text-xs text-[#342a24]">{money(product.price)}</p>
                        <div className="mt-auto flex items-center gap-4">
                          <button type="button" onClick={() => changeQuantity(item.id, item.qty, -1)} aria-label={`Remove one ${product.name}`}><Minus size={13} /></button>
                          <span className="text-xs">{item.qty}</span>
                          <button type="button" disabled={item.qty >= 10} onClick={() => changeQuantity(item.id, item.qty, 1)} aria-label={`Add one ${product.name}`}><Plus size={13} /></button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            <div className="border-t border-[#e5dbd2] pt-5">
              <div className="flex justify-between text-sm text-[#342a24]"><span>Subtotal</span><span>{money(subtotal)}</span></div>
              <p className="mt-2 text-[10px] leading-5 text-[#786c62]">Delivery fees are shown at checkout before you pay.</p>
              <Link
                href="/checkout"
                aria-disabled={cart.length === 0}
                onClick={(event) => {
                  if (cart.length === 0) event.preventDefault();
                  else setBagOpen(false);
                }}
                className={`mt-5 block w-full bg-[#3a3028] py-4 text-center text-[10px] uppercase tracking-[.2em] text-white transition hover:bg-[#574638] ${cart.length === 0 ? 'pointer-events-none opacity-40' : ''}`}
              >
                Continue to checkout
              </Link>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
