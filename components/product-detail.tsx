'use client';
/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ChevronRight, Gift, Minus, Plus, RotateCcw, Ruler, ShieldCheck, Sparkles, Star, Truck, X } from 'lucide-react';
import { useCart } from './cart-provider';
import CustomerPhotoReviews from './customer-photo-reviews';
import ProductCard from './product-card';
import type { CustomerImageReview } from '@/lib/review-shared';
import { LENGTH_GUIDE, money, type Product } from '@/lib/products';

export default function ProductDetail({
  product, bundleItems, partOfHampers, related, reviews, reviewsEnabled,
}: {
  product: Product;
  bundleItems: Product[];
  partOfHampers: Product[];
  related: Product[];
  reviews: CustomerImageReview[];
  reviewsEnabled: boolean;
}) {
  const { addItem, openDrawer } = useCart();
  const router = useRouter();
  const images = [product.image, ...product.gallery.filter((src) => src !== product.image)];
  const [active, setActive] = useState(0);
  const [qty, setQty] = useState(1);
  const hasSizes = product.sizes.length > 0;
  const [size, setSize] = useState<string | undefined>(product.sizes.length === 1 ? product.sizes[0] : undefined);
  const [sizeNudge, setSizeNudge] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const isLengthSizes = hasSizes && product.sizes.every((s) => /^\d{2}$/.test(s));
  /** Adds to the bag, or asks for a size first. Returns whether it was added. */
  function add(then?: () => void) {
    if (hasSizes && !size) {
      setSizeNudge(true);
      buyRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    addItem(product, qty, size);
    then?.();
  }
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [showSticky, setShowSticky] = useState(false);
  const buyRef = useRef<HTMLDivElement>(null);
  const swipeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = buyRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setShowSticky(!entry.isIntersecting && entry.boundingClientRect.top < 0));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  function onSwipe() {
    const el = swipeRef.current;
    if (el) setActive(Math.round(el.scrollLeft / el.clientWidth));
  }
  const bundleValue = bundleItems.reduce((sum, item) => sum + item.price, 0);
  const savings = product.kind === 'hamper' && bundleValue > product.price ? bundleValue - product.price : 0;
  const discount = product.compareAt ? Math.round((1 - product.price / product.compareAt) * 100) : 0;
  const avgRating = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  const details = [
    product.fabric && { title: product.kind === 'accessory' ? 'Material' : 'Fabric & feel', body: product.fabric },
    hasSizes && { title: 'Size & fit', body: isLengthSizes
      ? `Sizes are the abaya length in inches, measured from the shoulder to the hem. Pick the length that sits just above your ankle with the footwear you usually wear. Not sure? Message us your height and we'll help.`
      : 'Choose your usual size. Abayas are cut with a relaxed, flowing fit. Not sure? Message us your height and usual size and we\'ll help.' },
    product.wearInstructions && { title: product.kind === 'accessory' ? 'How to use' : 'How to wear', body: product.wearInstructions },
    product.careInstructions && { title: 'Care guide', body: product.careInstructions },
    { title: 'Delivery & payment', body: 'Packed by hand and shipped across India. Delivery charges are shown at checkout before you pay. Payments are secured by Razorpay (UPI, cards, net banking, wallets).' },
  ].filter(Boolean) as { title: string; body: string }[];

  return (
    <main>
      <div className="container-x hidden pt-6 sm:block">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12.5px] text-muted">
          <Link href="/" className="hover:text-ink">Home</Link><ChevronRight size={13} />
          <Link href={`/collections?kind=${product.kind}`} className="hover:text-ink">{product.kind === 'hamper' ? 'Gift hampers' : product.kind === 'accessory' ? 'Accessories' : 'Hijabs'}</Link><ChevronRight size={13} />
          <span className="truncate text-ink">{product.name}</span>
        </nav>
      </div>

      <section className="container-x mt-3 grid gap-6 sm:mt-6 sm:gap-10 lg:grid-cols-[1.1fr_.9fr] lg:gap-16">
        {/* Gallery */}
        <div className="relative -mx-5 sm:hidden">
          <div ref={swipeRef} onScroll={onSwipe} className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto">
            {images.map((src, i) => (
              <img key={src} src={src} alt={i === 0 ? product.name : ''} loading={i === 0 ? 'eager' : 'lazy'} className="aspect-[3/4] w-full shrink-0 snap-center object-cover" />
            ))}
          </div>
          <div className="pointer-events-none absolute left-4 top-4 flex flex-col gap-2">
            {product.kind === 'hamper' && <span className="inline-flex items-center gap-1.5 rounded-full bg-clay px-3 py-1.5 text-[12px] text-white"><Gift size={13} /> Gift hamper</span>}
            {discount > 0 && <span className="w-fit rounded-full bg-ink px-3 py-1.5 text-[12px] text-white">Save {discount}%</span>}
          </div>
          {images.length > 1 && (
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
              {images.map((src, i) => (
                <button key={src} type="button" aria-label={`Photo ${i + 1}`} onClick={() => swipeRef.current?.scrollTo({ left: i * swipeRef.current.clientWidth, behavior: 'smooth' })}
                  className={`h-1.5 rounded-full transition-all ${i === active ? 'w-5 bg-white' : 'w-1.5 bg-white/60'}`} />
              ))}
            </div>
          )}
        </div>
        <div className="hidden flex-col-reverse gap-4 sm:flex sm:flex-row">
          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto sm:flex-col sm:overflow-visible">
              {images.map((src, i) => (
                <button key={src} type="button" onClick={() => setActive(i)} aria-label={`Show image ${i + 1}`}
                  className={`shrink-0 overflow-hidden rounded-xl border-2 transition ${i === active ? 'border-cocoa' : 'border-transparent opacity-60 hover:opacity-100'}`}>
                  <img src={src} alt="" className="h-24 w-[76px] object-cover" />
                </button>
              ))}
            </div>
          )}
          <div className="relative flex-1 overflow-hidden rounded-[28px] bg-cream lg:sticky lg:top-24 lg:self-start"
            onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }); }}
            onMouseLeave={() => setZoom(null)}>
            <img key={images[active]} src={images[active]} alt={product.name}
              className="aspect-[3/4] w-full animate-fade-in object-cover transition-transform duration-300"
              style={zoom ? { transform: 'scale(1.6)', transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined} />
            <div className="pointer-events-none absolute left-4 top-4 flex flex-col gap-2">
              {product.kind === 'hamper' && <span className="inline-flex items-center gap-1.5 rounded-full bg-clay px-3 py-1.5 text-[12px] text-white"><Gift size={13} /> Gift hamper</span>}
              {discount > 0 && <span className="w-fit rounded-full bg-ink px-3 py-1.5 text-[12px] text-white">Save {discount}%</span>}
            </div>
          </div>
        </div>

        {/* Info */}
        <div className="lg:pt-4">
          <p className="eyebrow">{product.category}{product.pattern ? ` · ${product.pattern}` : ''}</p>
          <h1 className="h-display mt-2 text-[36px] sm:mt-3 sm:text-[56px]">{product.name}</h1>
          {reviews.length > 0 && (
            <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-[13px] text-muted hover:text-ink">
              <span className="flex text-clay">{[1, 2, 3, 4, 5].map((s) => <Star key={s} size={14} fill={s <= Math.round(avgRating) ? 'currentColor' : 'none'} />)}</span>
              {avgRating.toFixed(1)} · {reviews.length} photo {reviews.length === 1 ? 'review' : 'reviews'}
            </a>
          )}
          <div className="mt-3 flex items-baseline gap-3 sm:mt-5">
            <p className="font-serif text-[32px] tabular-nums sm:text-[36px]">{money(product.price)}</p>
            {product.compareAt && <p className="text-[18px] tabular-nums text-muted line-through">{money(product.compareAt)}</p>}
          </div>
          {savings > 0 && <p className="mt-1 text-[14px] text-sage">Worth {money(bundleValue)} separately — you save {money(savings)}</p>}
          <p className="mt-5 whitespace-pre-line text-[15.5px] leading-[1.8] text-cocoa-soft">{product.description}</p>

          {(product.color || product.fabric) && (
            <dl className="mt-6 grid grid-cols-2 gap-3">
              {product.color && <div className="rounded-2xl bg-cream/70 p-4"><dt className="text-[11px] uppercase tracking-[.16em] text-muted">Colour</dt><dd className="mt-1 text-[15px]">{product.color}</dd></div>}
              {product.fabric && <div className="rounded-2xl bg-cream/70 p-4"><dt className="text-[11px] uppercase tracking-[.16em] text-muted">{product.kind === 'accessory' ? 'Material' : 'Fabric'}</dt><dd className="mt-1 line-clamp-2 text-[15px]">{product.fabric}</dd></div>}
            </dl>
          )}

          {bundleItems.length > 0 && (
            <div className="mt-6 rounded-[22px] border border-line bg-white p-5">
              <p className="flex items-center gap-2 text-[13px] font-medium text-ink"><Gift size={16} className="text-clay" /> What&apos;s inside this hamper</p>
              <ul className="mt-4 space-y-3">
                {bundleItems.map((item) => (
                  <li key={item.id}>
                    <Link href={`/products/${item.slug}`} className="group flex items-center gap-3">
                      <img src={item.image} alt="" className="h-14 w-12 rounded-lg object-cover" />
                      <span className="min-w-0 flex-1"><span className="block truncate text-[14.5px] group-hover:text-clay">{item.name}</span><span className="text-[12px] text-muted">{item.category}</span></span>
                      <span className="text-[13px] tabular-nums text-muted">{money(item.price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {hasSizes && (
            <div className="mt-6 sm:mt-8">
              <div className="flex items-center justify-between">
                <p className={`text-[13px] ${sizeNudge && !size ? 'font-medium text-clay' : 'text-ink'}`}>
                  {size ? <>Size: <strong>{size}</strong>{isLengthSizes ? ' inches' : ''}</> : sizeNudge ? 'Please choose a size' : `Choose ${isLengthSizes ? 'length' : 'size'}`}
                </p>
                {isLengthSizes && <button type="button" onClick={() => setGuideOpen(true)} className="inline-flex items-center gap-1 text-[12.5px] text-muted underline underline-offset-4 hover:text-ink"><Ruler size={13} /> Length guide</button>}
              </div>
              <div role="radiogroup" aria-label="Size" className={`mt-2.5 flex flex-wrap gap-2 rounded-2xl transition ${sizeNudge && !size ? 'animate-bump' : ''}`}>
                {product.sizes.map((s) => (
                  <button key={s} type="button" role="radio" aria-checked={size === s} onClick={() => { setSize(s); setSizeNudge(false); }}
                    className={`h-12 min-w-[56px] rounded-xl border px-3 text-[14.5px] tabular-nums transition ${size === s ? 'border-cocoa bg-cocoa text-ivory' : sizeNudge ? 'border-clay/60 bg-white' : 'border-line bg-white hover:border-cocoa'}`}>{s}</button>
                ))}
              </div>
            </div>
          )}

          <div ref={buyRef} className={`${hasSizes ? 'mt-4' : 'mt-6 sm:mt-8'} flex items-center gap-3`}>
            <div className="inline-flex h-[52px] shrink-0 items-center rounded-full border border-line bg-white">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="px-4 text-cocoa hover:text-clay" aria-label="Decrease quantity"><Minus size={15} /></button>
              <span className="w-8 text-center tabular-nums">{qty}</span>
              <button type="button" onClick={() => setQty((q) => Math.min(10, q + 1))} className="px-4 text-cocoa hover:text-clay" aria-label="Increase quantity"><Plus size={15} /></button>
            </div>
            <button type="button" disabled={!product.inStock} onClick={() => add(openDrawer)} className="btn-primary h-[52px] flex-1">
              {!product.inStock ? 'Sold out' : hasSizes && !size ? 'Select a size' : <>Add to bag · {money(product.price * qty)}</>}
            </button>
          </div>
          {product.inStock && (
            <button type="button" onClick={() => add(() => router.push('/checkout'))} className="btn-outline mt-3 h-[52px] w-full">Buy it now</button>
          )}

          <ul className="mt-6 grid grid-cols-3 gap-2 text-center text-[11.5px] text-muted sm:mt-8 sm:gap-3 sm:text-[12px]">
            <li className="rounded-2xl border border-line p-3"><Truck size={18} className="mx-auto mb-1.5 text-clay" />Pan-India delivery</li>
            <li className="rounded-2xl border border-line p-3"><ShieldCheck size={18} className="mx-auto mb-1.5 text-clay" />Secure Razorpay</li>
            <li className="rounded-2xl border border-line p-3"><RotateCcw size={18} className="mx-auto mb-1.5 text-clay" />Help on WhatsApp/IG</li>
          </ul>

          <div className="mt-8 divide-y divide-line border-y border-line">
            {details.map((d, i) => (
              <details key={d.title} open={i === 0} className="group py-4">
                <summary className="flex min-h-[40px] cursor-pointer list-none items-center justify-between text-[15px] text-ink">
                  {d.title}<Plus size={16} className="transition group-open:rotate-45" />
                </summary>
                <p className="mt-3 whitespace-pre-line text-[14.5px] leading-7 text-muted">{d.body}</p>
              </details>
            ))}
          </div>

          {product.tags.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {product.tags.map((tag) => <Link key={tag} href={`/collections?q=${encodeURIComponent(tag)}`} className="rounded-full bg-cream px-3 py-1.5 text-[12px] text-cocoa-soft hover:bg-sand">#{tag}</Link>)}
            </div>
          )}

          {partOfHampers.length > 0 && (
            <Link href={`/products/${partOfHampers[0].slug}`} className="mt-6 flex items-center gap-4 rounded-[22px] bg-cocoa p-4 text-ivory transition hover:bg-cocoa-soft">
              <img src={partOfHampers[0].image} alt="" className="h-16 w-16 rounded-xl object-cover" />
              <span className="flex-1"><span className="flex items-center gap-1.5 text-[11px] uppercase tracking-[.16em] text-taupe"><Sparkles size={12} /> Also in a gift hamper</span><span className="mt-1 block font-serif text-[20px]">{partOfHampers[0].name}</span></span>
              <ChevronRight size={18} />
            </Link>
          )}
        </div>
      </section>

      <div id="reviews" className="scroll-mt-24">
        <CustomerPhotoReviews productId={product.id} productSlug={product.slug} reviews={reviews} enabled={reviewsEnabled} />
      </div>

      {related.length > 0 && (
        <section className="container-x py-12 sm:py-16">
          <p className="eyebrow">You may also like</p>
          <h2 className="h-section mt-3">Pairs beautifully with</h2>
          <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:mt-8 sm:gap-x-4 sm:gap-y-10 md:grid-cols-4">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {product.inStock && (
        <div className={`fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-30 border-t border-line bg-white/95 px-4 py-3 backdrop-blur-xl transition-transform duration-300 lg:hidden ${showSticky ? 'translate-y-0' : 'translate-y-[200%]'}`}>
          <div className="flex items-center gap-3">
            <img src={product.image} alt="" className="h-12 w-10 rounded-lg object-cover" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-serif text-[17px] leading-tight">{product.name}</p>
              <p className="text-[13px] tabular-nums text-muted">{money(product.price)}</p>
            </div>
            <button type="button" onClick={() => add(openDrawer)} className="btn-primary min-h-[44px] px-5">{hasSizes && !size ? 'Choose size' : 'Add to bag'}</button>
          </div>
        </div>
      )}
      {guideOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label="Abaya length guide">
          <button type="button" aria-label="Close" onClick={() => setGuideOpen(false)} className="absolute inset-0 animate-fade-in bg-ink/50 backdrop-blur-sm" />
          <div className="relative w-full max-w-md animate-scale-in rounded-t-[28px] bg-ivory p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-lift sm:rounded-[28px]">
            <div className="flex items-start justify-between">
              <div><p className="eyebrow">Find your length</p><h3 className="mt-2 font-serif text-[30px] leading-tight">Abaya length guide</h3></div>
              <button type="button" onClick={() => setGuideOpen(false)} className="icon-btn" aria-label="Close"><X size={18} /></button>
            </div>
            <table className="mt-5 w-full text-[14.5px]">
              <thead><tr className="border-b border-line text-left text-[11px] uppercase tracking-[.16em] text-muted"><th className="pb-2 font-normal">Your height</th><th className="pb-2 text-right font-normal">Abaya length</th></tr></thead>
              <tbody>
                {LENGTH_GUIDE.filter((row) => product.sizes.includes(row.length)).map((row) => (
                  <tr key={row.length} className="border-b border-line/70"><td className="py-3">{row.height}</td><td className="py-3 text-right font-medium tabular-nums">{row.length}&quot;</td></tr>
                ))}
              </tbody>
            </table>
            <p className="mt-4 text-[12.5px] leading-6 text-muted">Length is measured from the shoulder to the hem. This is a general guide; if you like wearing heels, or are between two lengths, go one size up.</p>
          </div>
        </div>
      )}
    </main>
  );
}
