'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Check, ShoppingBag } from 'lucide-react';
import { useCart } from '@/components/cart-provider';
import CustomerPhotoReviews from '@/components/customer-photo-reviews';
import type { CustomerImageReview } from '@/lib/review-shared';
import type { Product } from '@/lib/products';

const money = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;

export default function ProductDetail({
  product,
  reviews,
  reviewsEnabled,
}: {
  product: Product;
  reviews: CustomerImageReview[];
  reviewsEnabled: boolean;
}) {
  const { addItem, count } = useCart();
  const [added, setAdded] = useState(false);

  function addToBag() {
    addItem(product);
    setAdded(true);
  }

  return (
    <main className="min-h-screen bg-[#fbf8f3] text-[#342a24]">
      <header className="border-b border-[#e8dfd4] px-5 py-5 sm:px-8">
        <div className="mx-auto flex max-w-[1180px] items-center justify-between">
          <Link href="/" className="font-serif text-xl tracking-[.16em]">ZAIRA <span className="text-[9px] uppercase tracking-[.3em]">Modesty</span></Link>
          <Link href="/" className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[.14em]"><ShoppingBag size={15} /> Bag ({count})</Link>
        </div>
      </header>

      <div className="mx-auto max-w-[1180px] px-5 py-8 sm:px-8 md:py-12">
        <Link href="/collections" className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[.13em] text-[#786c62]"><ArrowLeft size={14} /> Back to collections</Link>
        <div className="mt-7 grid gap-9 md:grid-cols-2 md:gap-16">
          <div className="aspect-[.82] overflow-hidden bg-[#eee6dc]">
            <img src={product.image} alt={`${product.name} in ${product.color}`} className="h-full w-full object-cover" />
          </div>
          <div className="flex flex-col justify-center py-2">
            <p className="section-kicker">{product.category} · {product.pattern}</p>
            <h1 className="mt-3 font-serif text-4xl leading-tight sm:text-5xl">{product.name}</h1>
            <div className="mt-4 flex items-baseline gap-3">
              <p className="text-lg">{money(product.price)}</p>
              {product.compareAt && <p className="text-sm text-[#93867a] line-through">{money(product.compareAt)}</p>}
            </div>
            <p className="mt-5 text-sm leading-7 text-[#71645a]">{product.description}</p>

            <dl className="mt-7 grid grid-cols-2 gap-3 border-y border-[#e5dbd2] py-5 text-xs">
              <div><dt className="text-[9px] uppercase tracking-[.15em] text-[#8b8179]">Colour</dt><dd className="mt-2">{product.color}</dd></div>
              <div><dt className="text-[9px] uppercase tracking-[.15em] text-[#8b8179]">Pattern</dt><dd className="mt-2">{product.pattern}</dd></div>
              <div className="col-span-2"><dt className="text-[9px] uppercase tracking-[.15em] text-[#8b8179]">Fabric / material</dt><dd className="mt-2 leading-5">{product.fabric}</dd></div>
            </dl>

            <section className="mt-6">
              <h2 className="font-serif text-xl">How to wear</h2>
              <p className="mt-2 text-xs leading-6 text-[#71645a]">{product.wearInstructions}</p>
            </section>
            <section className="mt-5">
              <h2 className="font-serif text-xl">Care guide</h2>
              <p className="mt-2 text-xs leading-6 text-[#71645a]">{product.careInstructions}</p>
            </section>

            {product.tags.length > 0 && (
              <div className="mt-6">
                <p className="text-[9px] uppercase tracking-[.15em] text-[#8b8179]">Explore tags</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {product.tags.map((tag) => (
                    <Link key={tag} href={`/?tag=${encodeURIComponent(tag)}`} className="border border-[#ded5cd] px-2.5 py-1.5 text-[10px] text-[#6b5b4e] hover:border-[#9a6554]">
                      #{tag}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <p className="mt-6 border-l-2 border-[#bca28e] pl-3 text-[10px] leading-5 text-[#8b8179]">
              Preview catalogue information. Confirm exact fibre composition and follow the garment care label before launch or purchase.
            </p>
            <button type="button" onClick={addToBag} className="button-primary mt-7 w-full justify-center">
              Add to bag <ArrowRight size={15} />
            </button>
            {added && (
              <p role="status" className="mt-3 flex items-center justify-center gap-2 text-xs text-[#617052]"><Check size={14} /> Added to your bag. <Link href="/checkout" className="underline underline-offset-2">Review draft checkout</Link></p>
            )}
          </div>
        </div>
      </div>
      <CustomerPhotoReviews productId={product.id} productSlug={product.slug} reviews={reviews} enabled={reviewsEnabled} />
    </main>
  );
}
