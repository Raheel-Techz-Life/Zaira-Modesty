'use client';
/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Droplets, Gift, Leaf, PencilLine, Plus, Sparkles, Star, Sun, Wind } from 'lucide-react';
import ProductCard from './product-card';
import Reveal from './reveal';
import type { CommunityImageReview } from '@/lib/review-shared';
import { PRODUCT_KINDS, money, type Product, type ProductKind } from '@/lib/products';
import type { StorefrontContent } from '@/lib/storefront-content';

const CATEGORY_TILES: { kind: ProductKind; title: string; blurb: string; image: string; tint: string }[] = [
  { kind: 'hijab', title: 'Hijabs', blurb: 'Chiffon, modal, satin & more', image: '/images/hijab-blue-veil.jpg', tint: 'from-[#3a2c24]/70' },
  { kind: 'accessory', title: 'Accessories', blurb: 'Undercaps, magnets & pins', image: '/images/pexels-black-hijab.jpg', tint: 'from-[#2b211b]/75' },
  { kind: 'hamper', title: 'Gift hampers', blurb: 'Curated sets, ready to gift', image: '/images/pexels-beige-hijab.jpg', tint: 'from-[#6b3b2d]/70' },
];

export default function Storefront({
  content, products, communityReviews, isOwner,
}: {
  content: StorefrontContent;
  products: Product[];
  communityReviews: CommunityImageReview[];
  reviewsEnabled: boolean;
  isOwner: boolean;
  initialSearch?: string;
}) {
  const [tab, setTab] = useState<'all' | ProductKind>('all');
  const counts = useMemo(() => Object.fromEntries(PRODUCT_KINDS.map((k) => [k.value, products.filter((p) => p.kind === k.value).length])), [products]);
  const tabProducts = useMemo(() => (tab === 'all' ? products : products.filter((p) => p.kind === tab)).slice(0, 8), [products, tab]);
  const hampers = products.filter((p) => p.kind === 'hamper');
  const spotlight = hampers[0];
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  return (
    <main>

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="container-x grid items-center gap-8 pb-6 pt-6 md:grid-cols-[1.05fr_.95fr] md:gap-14 md:pb-24 md:pt-12">
          <div className="relative z-10">
            <p className="eyebrow animate-fade-up flex items-center gap-2"><Sparkles size={13} /> {content.heroEyebrow}</p>
            <h1 className="h-display mt-4 animate-fade-up text-[50px] [animation-delay:80ms] sm:mt-5 sm:text-[76px] lg:text-[96px]">
              {content.heroTitle}<br />
              <em className="font-normal italic text-clay">{content.heroAccent}</em>
            </h1>
            <p className="mt-5 max-w-[460px] animate-fade-up text-[15px] leading-[1.7] sm:mt-6 sm:text-[16px] sm:leading-[1.75] text-cocoa-soft [animation-delay:160ms]">{content.heroBody}</p>
            <div className="mt-7 flex animate-fade-up flex-col gap-2.5 [animation-delay:240ms] sm:mt-9 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <Link href="/collections" className="btn-primary group w-full whitespace-nowrap sm:w-auto">
                {content.heroCta} <ArrowRight size={16} className="transition group-hover:translate-x-1" />
              </Link>
              <Link href="/collections?kind=hamper" className="btn-outline w-full sm:w-auto"><Gift size={16} /> Build a gift</Link>
            </div>
            {/* Shop counters: desktop only, and only once there is something to count. */}
            {products.length > 0 && (
            <dl className="mt-12 hidden max-w-md animate-fade-up grid-cols-3 gap-6 border-t border-line pt-6 [animation-delay:320ms] sm:grid">
              <div><dt className="text-[11px] uppercase tracking-[.16em] text-muted">Pieces</dt><dd className="mt-1 font-serif text-[30px]">{products.length || '—'}</dd></div>
              <div><dt className="text-[11px] uppercase tracking-[.16em] text-muted">Fabrics</dt><dd className="mt-1 font-serif text-[30px]">{new Set(products.map((p) => p.category)).size || '—'}</dd></div>
              <div><dt className="text-[11px] uppercase tracking-[.16em] text-muted">Hampers</dt><dd className="mt-1 font-serif text-[30px]">{hampers.length || '—'}</dd></div>
            </dl>
            )}
          </div>

          <div className="relative mx-auto w-full max-w-[540px]">
            <div aria-hidden="true" className="absolute -right-10 -top-10 h-72 w-72 rounded-full bg-sand/70 blur-2xl" />
            <div aria-hidden="true" className="absolute -bottom-12 -left-12 h-64 w-64 rounded-full bg-clay-soft/25 blur-2xl" />
            <div className="relative grid grid-cols-[1.3fr_1fr] gap-3 sm:gap-4">
              <div className="row-span-2 overflow-hidden rounded-[200px_200px_28px_28px] bg-cream shadow-lift">
                <img src={content.storyImage || '/images/unsplash-brown-hijab.jpg'} alt="Woman wearing a warm brown hijab" className="aspect-[3/4.4] h-full w-full animate-ken-burns object-cover" />
              </div>
              <div className="overflow-hidden rounded-[28px] bg-cream shadow-soft">
                <img src="/images/hijab-striped-model.jpg" alt="Cream hijab draped softly" className="aspect-square h-full w-full object-cover" />
              </div>
              <div className="flex flex-col justify-between rounded-[22px] bg-cocoa p-4 text-ivory shadow-soft sm:rounded-[28px] sm:p-5">
                <Star size={18} className="text-taupe" fill="currentColor" />
                <p className="font-serif text-[18px] leading-tight sm:text-[22px]">Soft on the skin, easy to drape.</p>
                <Link href="/collections" className="inline-flex items-center gap-1 text-[12px] text-taupe hover:text-white">Shop now <ArrowUpRight size={13} /></Link>
              </div>
            </div>
            {spotlight && (
              <Link href={`/products/${spotlight.slug}`} className="relative mt-4 flex items-center gap-3 rounded-2xl sm:absolute sm:-bottom-6 sm:mt-0 sm:left-4 border border-line bg-white/95 p-2.5 pr-5 shadow-lift backdrop-blur transition hover:-translate-y-1 md:-left-8">
                <img src={spotlight.image} alt="" className="h-14 w-14 rounded-xl object-cover" />
                <span><span className="block text-[10.5px] uppercase tracking-[.16em] text-clay">Featured hamper</span><span className="block font-serif text-[18px] leading-tight">{spotlight.name}</span><span className="text-[13px] text-muted">{money(spotlight.price)}</span></span>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* CATEGORY TILES */}
      {content.sections.collection && (
        <section id="collections" className="container-x scroll-mt-24 pb-10 pt-4 sm:py-10">
          <Reveal className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">{content.collectionKicker}</p>
              <h2 className="h-section mt-3">{content.collectionHeading}</h2>
            </div>
            <p className="max-w-sm text-[15px] leading-7 text-muted">{content.collectionIntro}</p>
          </Reveal>
          <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 sm:-mx-8 sm:px-8 md:mx-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0">
            {CATEGORY_TILES.map((tile, i) => (
              <Reveal key={tile.kind} delay={i * 90} className="w-[72%] shrink-0 snap-start sm:w-[45%] md:w-auto">
                <Link href={`/collections?kind=${tile.kind}`} className="group relative block aspect-[4/5] overflow-hidden rounded-[28px] bg-cream md:aspect-[3/4]">
                  <img src={tile.image} alt="" loading="lazy" className="h-full w-full object-cover transition duration-[1200ms] ease-out group-hover:scale-110" />
                  <div className={`absolute inset-0 bg-gradient-to-t ${tile.tint} via-transparent to-transparent`} />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-5 text-ivory sm:p-6">
                    <div>
                      <p className="text-[11px] uppercase tracking-[.2em] text-ivory/75">{counts[tile.kind] ? `${counts[tile.kind]} pieces` : 'Coming soon'}</p>
                      <h3 className="mt-1 font-serif text-[30px] leading-none sm:text-[38px]">{tile.title}</h3>
                      <p className="mt-2 text-[14px] text-ivory/80">{tile.blurb}</p>
                    </div>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ivory text-cocoa sm:h-12 sm:w-12 transition duration-500 group-hover:rotate-[-45deg] group-hover:bg-clay group-hover:text-white"><ArrowRight size={18} /></span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* PRODUCTS */}
      <section id="shop" className="container-x scroll-mt-24 py-12 md:py-20">
        <Reveal className="mb-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow">New in</p>
            <h2 className="h-section mt-3">Pieces to love, every day</h2>
          </div>
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label="Filter products">
            {[{ value: 'all' as const, plural: 'All' }, ...PRODUCT_KINDS].map((k) => (
              <button key={k.value} role="tab" aria-selected={tab === k.value} type="button" onClick={() => setTab(k.value)} className={`chip ${tab === k.value ? 'chip-active' : ''}`}>
                {k.plural}
              </button>
            ))}
          </div>
        </Reveal>

        {tabProducts.length > 0 ? (
          <div key={tab} className="grid animate-fade-in grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-4 sm:gap-y-10 md:grid-cols-3 lg:grid-cols-4">
            {tabProducts.map((product, i) => <ProductCard key={product.id} product={product} priority={i < 4} />)}
          </div>
        ) : (
          <div className="flex flex-col items-center rounded-[28px] border border-dashed border-taupe/60 bg-cream/40 px-6 py-20 text-center">
            <Sparkles className="text-clay" size={26} strokeWidth={1.4} />
            <p className="mt-4 font-serif text-[30px]">{products.length ? 'Nothing here just yet' : 'The collection is being prepared'}</p>
            <p className="mt-2 max-w-md text-[14px] text-muted">{products.length ? 'Try another category.' : 'New hijabs, accessories and gift hampers will appear here as soon as they are published.'}</p>
            {isOwner && <Link href="/admin?tab=products" className="btn-primary mt-6"><Plus size={16} /> Add your first product</Link>}
          </div>
        )}
        {products.length > 8 && (
          <div className="mt-12 flex justify-center"><Link href="/collections" className="btn-outline">View all {products.length} pieces <ArrowRight size={16} /></Link></div>
        )}
      </section>

      {/* HAMPER SPOTLIGHT */}
      <section className="py-6">
        <div className="container-x">
          <Reveal className="relative grid overflow-hidden rounded-[36px] bg-cocoa text-ivory md:grid-cols-2">
            <div className="relative z-10 p-6 sm:p-12 lg:p-16">
              <p className="text-[11px] uppercase tracking-[.22em] text-taupe">Gifting, made thoughtful</p>
              <h2 className="mt-4 font-serif text-[36px] leading-[1.05] sm:text-[52px]">A hamper for <em className="text-clay-soft">every</em> occasion.</h2>
              <p className="mt-5 max-w-md text-[15px] leading-7 text-ivory/70">Eid, birthdays, weddings or just because — hijabs paired with the little accessories that complete them, wrapped and ready to give.</p>
              {spotlight ? (
                <div className="mt-8 rounded-2xl border border-white/15 bg-white/5 p-4">
                  <p className="text-[12px] text-ivory/60">Inside “{spotlight.name}”</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {spotlight.bundleProductIds.map((id) => byId.get(id)).filter(Boolean).slice(0, 5).map((item) => (
                      <span key={item!.id} className="inline-flex items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-3 text-[12.5px]">
                        <img src={item!.image} alt="" className="h-6 w-6 rounded-full object-cover" /> {item!.name}
                      </span>
                    ))}
                    {spotlight.bundleProductIds.length === 0 && <span className="text-[13px] text-ivory/70">{spotlight.description.slice(0, 120)}</span>}
                  </div>
                </div>
              ) : null}
              <Link href="/collections?kind=hamper" className="btn-light mt-8">Explore gift hampers <ArrowRight size={16} /></Link>
            </div>
            <div className="relative min-h-[240px] sm:min-h-[320px]">
              <img src={spotlight?.image || '/images/pexels-beige-hijab.jpg'} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-r from-cocoa via-cocoa/20 to-transparent md:from-cocoa md:via-transparent" />
            </div>
          </Reveal>
        </div>
      </section>

      {/* COMMUNITY */}
      <section id="community" className="container-x scroll-mt-24 py-14 sm:py-20">
        <Reveal className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">#WearingZaira</p>
            <h2 className="h-section mt-3">Seen on you</h2>
          </div>
          <p className="max-w-sm text-[14px] text-muted">Real customer photos, shared with permission and approved with care.</p>
        </Reveal>
        {communityReviews.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
            {communityReviews.map((review, i) => (
              <Reveal key={review.id} delay={i * 70}>
                <Link href={`/products/${review.productSlug}#reviews`} className="group relative block aspect-[4/5] overflow-hidden rounded-[22px] bg-cream">
                  <img src={review.imageUrl} alt={`Customer wearing ${review.productName}`} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                  <span className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-ink/80 to-transparent p-4 pt-12 text-white">
                    <span className="text-[13px]">{review.productName}</span>
                    <span className="inline-flex items-center gap-1 text-[12px]"><Star size={12} fill="currentColor" /> {review.rating}</span>
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
            {['/images/unsplash-brown-hijab.jpg', '/images/hijab-blue-veil.jpg', '/images/pexels-black-hijab.jpg', '/images/hijab-striped-model.jpg'].map((src, i) => (
              <div key={src} className={`relative aspect-[4/5] overflow-hidden rounded-[22px] bg-cream ${i % 2 ? 'md:mt-10' : ''}`}>
                <img src={src} alt="" loading="lazy" className="h-full w-full object-cover opacity-90" />
              </div>
            ))}
            <p className="col-span-full mt-2 text-center text-[14px] text-muted">Your photo could be next — share your look on any product page.</p>
          </div>
        )}
      </section>

      {/* STYLE / STORY */}
      {content.sections.story && (
        <section id="story" className="scroll-mt-24 bg-cream/70 py-14 md:py-28">
          <div className="container-x grid items-center gap-12 md:grid-cols-2 md:gap-20">
            <Reveal className="relative">
              <div className="overflow-hidden rounded-[32px] bg-sand">
                <img src={content.storyImage} alt="" loading="lazy" className="aspect-[4/4.2] w-full object-cover sm:aspect-[4/5]" />
              </div>
              <div className="absolute -bottom-6 -right-2 max-w-[240px] rounded-2xl bg-ivory p-5 shadow-lift sm:-right-8">
                <p className="font-serif text-[20px] italic leading-snug text-clay">“Made for your kind of beautiful.”</p>
                <p className="mt-2 text-[12px] uppercase tracking-[.16em] text-muted">— Haniya, founder</p>
              </div>
            </Reveal>
            <Reveal delay={120}>
              <p className="eyebrow">{content.storyKicker}</p>
              <h2 className="h-section mt-3">{content.storyHeading}</h2>
              <p className="mt-6 text-[16px] leading-8 text-cocoa-soft">{content.storyBody}</p>
              <p className="mt-4 text-[16px] leading-8 text-cocoa-soft">{content.storySecondBody}</p>
              {content.sections.style && (
                <div className="mt-8 rounded-2xl border border-line bg-white/70 p-5">
                  <p className="font-serif text-[22px] leading-snug">{content.styleHeading}</p>
                  <p className="mt-2 text-[14px] leading-7 text-muted">{content.styleBody}</p>
                </div>
              )}
              <Link href="/collections" className="btn-primary mt-8">Find a piece that feels like you <ArrowRight size={16} /></Link>
            </Reveal>
          </div>
        </section>
      )}

      {/* TESTIMONIALS */}
      {content.sections.testimonials && content.testimonials.length > 0 && (
        <section id="testimonials" className="scroll-mt-24 bg-cream/60 py-14 md:py-24">
          <div className="container-x">
            <Reveal className="mx-auto max-w-xl text-center">
              <p className="eyebrow">{content.testimonialsKicker}</p>
              <h2 className="h-section mt-3">{content.testimonialsHeading}</h2>
            </Reveal>
            <div className="no-scrollbar -mx-5 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:mt-12 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
              {content.testimonials.map((t, i) => (
                <Reveal key={`${t.name}-${i}`} delay={(i % 3) * 80} className="w-[82%] shrink-0 snap-center sm:w-auto">
                  <figure className="flex h-full flex-col rounded-[24px] bg-white p-6 shadow-soft sm:p-7">
                    <div className="flex gap-0.5 text-taupe" aria-label={`${t.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }, (_, n) => <Star key={n} size={15} fill={n < t.rating ? 'currentColor' : 'none'} />)}
                    </div>
                    <blockquote className="mt-4 flex-1 font-serif text-[20px] leading-snug text-ink sm:text-[22px]">&ldquo;{t.quote}&rdquo;</blockquote>
                    <figcaption className="mt-5 flex items-center gap-3 border-t border-line pt-4">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-cocoa text-[14px] text-ivory">{t.name.charAt(0).toUpperCase()}</span>
                      <span className="text-[13.5px]"><span className="block text-ink">{t.name}</span>{t.place && <span className="text-muted">{t.place}</span>}</span>
                    </figcaption>
                  </figure>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CARE */}
      {content.sections.care && (
        <section id="care" className="container-x scroll-mt-24 py-14 md:py-24">
          <Reveal className="mx-auto max-w-xl text-center">
            <p className="eyebrow">{content.careKicker}</p>
            <h2 className="h-section mt-3">{content.careHeading}</h2>
            <p className="mt-4 text-[15px] leading-7 text-muted">{content.careIntro}</p>
          </Reveal>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-12 sm:gap-4 lg:grid-cols-4">
            {[
              { icon: Droplets, title: 'Wash gently', body: 'Cool water and a mild detergent for delicate fabrics.' },
              { icon: Wind, title: 'Air-dry flat', body: 'Skip wringing; reshape and let it dry naturally.' },
              { icon: Sun, title: 'Shade, not sun', body: 'Strong sunlight fades colours — dry in the shade.' },
              { icon: Leaf, title: 'Follow the label', body: 'Blends vary; each piece lists its own care.' },
            ].map(({ icon: Icon, title, body }, i) => (
              <Reveal key={title} delay={i * 80} className="group rounded-[22px] border border-line bg-white p-4 transition sm:rounded-[24px] sm:p-6 duration-500 hover:-translate-y-1 hover:shadow-soft">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-cream text-clay transition group-hover:bg-clay group-hover:text-white"><Icon size={20} strokeWidth={1.5} /></span>
                <h3 className="mt-4 font-serif text-[20px] sm:mt-5 sm:text-[24px]">{title}</h3>
                <p className="mt-1.5 text-[13px] leading-5 text-muted sm:mt-2 sm:text-[14px] sm:leading-6">{body}</p>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* FAQ */}
      {content.sections.faq && (
        <section id="faq" className="container-x scroll-mt-24 pb-8 pt-4">
          <div className="grid gap-6 rounded-[28px] bg-white p-6 sm:gap-10 sm:rounded-[32px] sm:p-12 md:grid-cols-[.8fr_1.2fr]">
            <div>
              <p className="eyebrow">{content.faqKicker}</p>
              <h2 className="h-section mt-3">{content.faqHeading}</h2>
              <p className="mt-4 text-[15px] leading-7 text-muted">{content.faqIntro}</p>
            </div>
            <div className="divide-y divide-line">
              {[
                ['How do I choose between fabrics?', 'Chiffon is light and floaty, modal drapes softly, satin has a gentle sheen, cotton is breathable for everyday, and pashmina is a generous, cosy wrap. Each product page lists its exact fabric.'],
                ['Can I customise a gift hamper?', 'Our hampers are curated sets, but message us on Instagram and we will happily help put together something special.'],
                ['How do I pay?', 'Checkout is secured by Razorpay — UPI, cards, net banking and wallets are supported. Your order is confirmed the moment payment is verified.'],
                ['Where can I see my orders?', 'Sign in with Google and open your profile. Every order you place while signed in appears there with its status.'],
              ].map(([q, a]) => (
                <details key={q} className="group py-5">
                  <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 text-[15px] text-ink sm:gap-6 sm:text-[16px]">
                    {q}
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line transition group-open:rotate-45 group-open:bg-cocoa group-open:text-white"><Plus size={15} /></span>
                  </summary>
                  <p className="mt-3 max-w-xl pr-10 text-[14.5px] leading-7 text-muted">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
