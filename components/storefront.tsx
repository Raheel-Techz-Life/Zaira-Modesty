'use client';
/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowRight, Droplets, Gift, Leaf, Plus, Ruler, ShieldCheck, Sparkles, Star, Truck, Wind } from 'lucide-react';
import ProductCard from './product-card';
import Reveal from './reveal';
import type { CommunityImageReview } from '@/lib/review-shared';
import { PRODUCT_KINDS, money, type Product, type ProductKind } from '@/lib/products';
import type { StorefrontContent } from '@/lib/storefront-content';

const CATEGORY_TILES: { kind: ProductKind; title: string; blurb: string; image: string }[] = [
  { kind: 'abaya', title: 'Abayas', blurb: 'Everyday, open & occasion cuts', image: '/images/abaya-onyx.svg' },
  { kind: 'hijab', title: 'Hijabs', blurb: 'Matching scarves & stoles', image: '/images/hijab-drape.svg' },
  { kind: 'accessory', title: 'Accessories', blurb: 'Undercaps, magnets & pins', image: '/images/accessory-undercap.svg' },
  { kind: 'hamper', title: 'Gift hampers', blurb: 'Curated sets, ready to gift', image: '/images/gift-hamper.svg' },
];

const PROMISES = [
  { icon: Ruler, label: 'Lengths 52–60' },
  { icon: Truck, label: 'Pan-India delivery' },
  { icon: ShieldCheck, label: 'Secure UPI & cards' },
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
      <section className="relative overflow-hidden bg-cocoa text-ivory">
        {/* Gold arch linework, echoing the arch around the photo. */}
        <svg aria-hidden="true" className="pointer-events-none absolute -right-24 top-0 h-full w-[60%] text-clay/20 md:right-0" viewBox="0 0 400 600" preserveAspectRatio="xMaxYMid slice" fill="none">
          <path d="M40 600V230C40 110 110 30 200 30s160 80 160 200v370" stroke="currentColor" />
          <path d="M70 600V240C70 135 128 62 200 62s130 73 130 178v360" stroke="currentColor" />
        </svg>
        <div className="container-x relative grid items-center gap-8 pb-10 pt-8 md:grid-cols-[1.1fr_.9fr] md:gap-16 md:py-20 lg:py-24">
          <div className="relative z-10">
            <p className="flex animate-fade-up items-center gap-3 text-[10.5px] font-medium uppercase tracking-[.3em] text-clay-soft"><span className="hairline bg-clay-soft" /> {content.heroEyebrow}</p>
            <h1 className="mt-5 animate-fade-up font-serif text-[46px] font-normal leading-[.98] tracking-[-.02em] [animation-delay:80ms] sm:text-[72px] lg:text-[88px]">
              {content.heroTitle}<br />
              <em className="font-normal italic text-clay-soft">{content.heroAccent}</em>
            </h1>
            <p className="mt-5 max-w-[460px] animate-fade-up text-[15px] leading-[1.75] text-ivory/70 [animation-delay:160ms] sm:mt-7 sm:text-[16px]">{content.heroBody}</p>
            <div className="mt-7 flex animate-fade-up flex-col gap-2.5 [animation-delay:240ms] sm:mt-9 sm:flex-row sm:items-center sm:gap-3">
              <Link href="/collections?kind=abaya" className="btn-light group w-full whitespace-nowrap sm:w-auto">
                {content.heroCta} <ArrowRight size={15} className="transition group-hover:translate-x-1" />
              </Link>
              <Link href="/collections?kind=hamper" className="btn w-full border border-ivory/30 text-ivory hover:border-ivory hover:bg-ivory hover:text-cocoa sm:w-auto"><Gift size={15} /> Gift hampers</Link>
            </div>
            <ul className="mt-8 hidden animate-fade-up gap-6 border-t border-ivory/15 pt-6 text-[12px] tracking-wide text-ivory/70 [animation-delay:320ms] sm:flex">
              {PROMISES.map(({ icon: Icon, label }) => <li key={label} className="flex items-center gap-2"><Icon size={15} className="text-clay-soft" strokeWidth={1.5} /> {label}</li>)}
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-[300px] sm:max-w-[400px]">
            <div className="arch border border-clay/50 p-2 sm:p-3">
              <div className="arch overflow-hidden bg-cream">
                <img src={content.heroImage || '/images/abaya-onyx.svg'} alt="An abaya from the Zaira collection" className="aspect-[3/4] w-full animate-ken-burns object-cover" />
              </div>
            </div>
            {spotlight ? (
              <Link href={`/products/${spotlight.slug}`} className="absolute -bottom-4 -left-4 flex max-w-[250px] items-center gap-3 rounded-md bg-ivory p-2.5 pr-4 text-ink shadow-lift transition hover:-translate-y-1 sm:-left-10">
                <img src={spotlight.image} alt="" className="h-14 w-12 rounded object-cover" />
                <span className="min-w-0"><span className="block text-[10px] uppercase tracking-[.2em] text-clay">Featured gift</span><span className="block truncate font-serif text-[16px] leading-tight">{spotlight.name}</span><span className="text-[12.5px] text-muted">{money(spotlight.price)}</span></span>
              </Link>
            ) : (
              <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-clay px-4 py-1.5 text-[10.5px] uppercase tracking-[.22em] text-ivory shadow-soft">New season</span>
            )}
          </div>
        </div>
      </section>

      {/* PROMISES — phones only (desktop shows them in the hero) */}
      <ul className="no-scrollbar flex justify-between gap-4 overflow-x-auto border-b border-line px-5 py-3.5 text-[11.5px] text-cocoa-soft sm:hidden">
        {PROMISES.map(({ icon: Icon, label }) => <li key={label} className="flex shrink-0 items-center gap-1.5"><Icon size={14} className="text-clay" strokeWidth={1.6} /> {label}</li>)}
      </ul>

      {/* CATEGORY TILES */}
      {content.sections.collection && (
        <section id="collections" className="container-x scroll-mt-24 pb-6 pt-10 sm:py-16">
          <Reveal className="mb-7 flex flex-wrap items-end justify-between gap-4 sm:mb-10">
            <div>
              <p className="eyebrow">{content.collectionKicker}</p>
              <h2 className="h-section mt-3">{content.collectionHeading}</h2>
            </div>
            <p className="max-w-sm text-[15px] leading-7 text-muted">{content.collectionIntro}</p>
          </Reveal>
          <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 sm:-mx-8 sm:px-8 md:mx-0 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible md:px-0">
            {CATEGORY_TILES.map((tile, i) => (
              <Reveal key={tile.kind} delay={i * 90} className="w-[62%] shrink-0 snap-start sm:w-[40%] md:w-auto">
                <Link href={`/collections?kind=${tile.kind}`} className="group block">
                  <div className="arch relative aspect-[3/4] overflow-hidden bg-cream">
                    <img src={tile.image} alt="" loading="lazy" className="h-full w-full object-cover transition duration-[1200ms] ease-out group-hover:scale-105" />
                    <span className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-ivory/95 text-cocoa shadow-soft transition duration-500 group-hover:rotate-[-45deg] group-hover:bg-cocoa group-hover:text-ivory"><ArrowRight size={16} /></span>
                  </div>
                  <div className="mt-3 flex items-baseline justify-between gap-2 px-1">
                    <h3 className="font-serif text-[22px] leading-none sm:text-[26px]">{tile.title}</h3>
                    <span className="text-[10.5px] uppercase tracking-[.18em] text-muted">{counts[tile.kind] ? `${counts[tile.kind]} ${counts[tile.kind] === 1 ? 'piece' : 'pieces'}` : 'Soon'}</span>
                  </div>
                  <p className="mt-1 px-1 text-[13px] text-muted">{tile.blurb}</p>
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
            <h2 className="h-section mt-3">Just arrived</h2>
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
          <div className="flex flex-col items-center rounded-xl border border-dashed border-taupe/60 bg-cream/40 px-6 py-20 text-center">
            <Sparkles className="text-clay" size={26} strokeWidth={1.4} />
            <p className="mt-4 font-serif text-[30px]">{products.length ? 'Nothing here just yet' : 'The collection is being prepared'}</p>
            <p className="mt-2 max-w-md text-[14px] text-muted">{products.length ? 'Try another category.' : 'New abayas, hijabs and gift hampers will appear here as soon as they are published.'}</p>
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
          <Reveal className="relative grid overflow-hidden rounded-xl bg-cocoa text-ivory md:grid-cols-2">
            <div className="relative z-10 p-6 sm:p-12 lg:p-16">
              <p className="text-[11px] uppercase tracking-[.22em] text-taupe">Gifting, made thoughtful</p>
              <h2 className="mt-4 font-serif text-[36px] leading-[1.05] sm:text-[52px]">A hamper for <em className="text-clay-soft">every</em> occasion.</h2>
              <p className="mt-5 max-w-md text-[15px] leading-7 text-ivory/70">Eid, nikah, birthdays or just because — an abaya with a matching hijab and the little finishing touches, wrapped and ready to give.</p>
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
              <img src={spotlight?.image || '/images/gift-hamper.svg'} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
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
                <Link href={`/products/${review.productSlug}#reviews`} className="group relative block aspect-[3/4] overflow-hidden rounded-lg bg-cream">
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
            {['/images/abaya-onyx.svg', '/images/abaya-sand.svg', '/images/abaya-mocha.svg', '/images/hijab-drape.svg'].map((src, i) => (
              <div key={src} className={`arch relative aspect-[3/4] overflow-hidden bg-cream ${i % 2 ? 'md:mt-10' : ''}`}>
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
              <div className="arch overflow-hidden bg-sand">
                <img src={content.storyImage} alt="" loading="lazy" className="aspect-[3/4] w-full object-cover" />
              </div>
              <div className="absolute -bottom-6 -right-2 max-w-[240px] rounded-md bg-ivory p-5 shadow-lift sm:-right-8">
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
              <Link href="/collections" className="btn-primary mt-8">Find your abaya <ArrowRight size={16} /></Link>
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
                  <figure className="flex h-full flex-col rounded-xl bg-white p-6 shadow-soft sm:p-7">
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
              { icon: Droplets, title: 'Wash cold', body: 'Gentle cycle or hand wash with a mild detergent, inside out.' },
              { icon: Wind, title: 'Hang to dry', body: 'Dry on a hanger in the shade so the fall stays smooth.' },
              { icon: Sparkles, title: 'Steam, don’t press', body: 'A steamer or a low iron on the reverse keeps the finish.' },
              { icon: Leaf, title: 'Store hanging', body: 'Keep abayas on wide hangers, away from direct sunlight.' },
            ].map(({ icon: Icon, title, body }, i) => (
              <Reveal key={title} delay={i * 80} className="group rounded-xl border border-line bg-white p-4 transition sm:p-6 duration-500 hover:-translate-y-1 hover:shadow-soft">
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
          <div className="grid gap-6 rounded-xl bg-white p-6 sm:gap-10 sm:p-12 md:grid-cols-[.8fr_1.2fr]">
            <div>
              <p className="eyebrow">{content.faqKicker}</p>
              <h2 className="h-section mt-3">{content.faqHeading}</h2>
              <p className="mt-4 text-[15px] leading-7 text-muted">{content.faqIntro}</p>
            </div>
            <div className="divide-y divide-line">
              {[
                ['How do I choose my abaya length?', 'Sizes are the abaya length in inches, from shoulder to hem. As a guide: 52 for 4′10″–5′0″, 54 for 5′1″–5′3″, 56 for 5′4″–5′6″, 58 for 5′7″–5′9″ and 60 for 5′10″ and above. Every product page has a length guide, and we are happy to help on WhatsApp or Instagram.'],
                ['Which fabric is right for me?', 'Nida is light, matte and flowy — lovely for everyday. Crepe has a softer, heavier drape. Korean nida and zoom resist wrinkles, great for travel. Linen blends breathe in the heat. Each product page lists its exact fabric.'],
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
