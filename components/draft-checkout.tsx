'use client';
/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { z } from 'zod';
import { Check, ChevronDown, ChevronLeft, Gift, Lock, MapPin, PartyPopper, Plus, ShieldCheck, UserRound } from 'lucide-react';
import { useCart } from '@/components/cart-provider';
import { INDIAN_STATES } from '@/components/address-form';
import { moneyPaise, type Product } from '@/lib/products';
import type { Viewer } from '@/lib/auth';
import type { SavedAddress } from '@/lib/account';

const preparedOrderSchema = z.object({
  keyId: z.string(),
  providerOrderId: z.string(),
  orderId: z.string().uuid(),
  orderNumber: z.string(),
  subtotalPaise: z.number().int(),
  amountPaise: z.number().int(),
  shippingPaise: z.number().int(),
  items: z.array(z.object({ id: z.string(), name: z.string(), size: z.string().optional(), unitPricePaise: z.number().int(), quantity: z.number().int() })),
});
const verifiedPaymentSchema = z.object({ orderNumber: z.string(), confirmed: z.literal(true) });

type PreparedOrder = z.infer<typeof preparedOrderSchema>;
type Customer = { name: string; email: string; phone: string; line1: string; line2: string; city: string; state: string; pincode: string };
type GiftDetails = { senderName: string; senderPhone: string; message: string; hidePrices: boolean };
type RazorpayPaymentResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayOptions = {
  key: string; amount: number; currency: 'INR'; name: string; description: string; order_id: string; image?: string;
  prefill: { name: string; email: string; contact: string };
  notes?: Record<string, string>;
  theme: { color: string };
  handler: (response: RazorpayPaymentResponse) => void;
  modal: { ondismiss: () => void };
};
declare global {
  interface Window { Razorpay?: new (options: RazorpayOptions) => { open: () => void; on: (event: string, cb: (r: { error?: { description?: string } }) => void) => void } }
}

let razorpayScriptPromise: Promise<void> | null = null;
function loadRazorpayScript() {
  if (window.Razorpay) return Promise.resolve();
  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => { razorpayScriptPromise = null; reject(new Error('Could not load the secure payment window. Check your connection and try again.')); };
      document.body.appendChild(script);
    });
  }
  return razorpayScriptPromise;
}

const STEPS = ['Details', 'Review', 'Pay'];

export default function DraftCheckout({ catalog, checkoutConfigured, viewer, addresses }: {
  catalog: Product[]; checkoutConfigured: boolean; viewer: Viewer | null; addresses: SavedAddress[];
}) {
  const { items, clearCart, removeItem, hydrated } = useCart();
  const defaultAddress = addresses.find((a) => a.isDefault) ?? addresses[0];
  const [selectedAddressId, setSelectedAddressId] = useState<string>(defaultAddress?.id ?? 'new');
  const [saveAddress, setSaveAddress] = useState(true);
  const [isGift, setIsGift] = useState(false);
  const [gift, setGift] = useState<GiftDetails | null>(null);
  const [preparedOrder, setPreparedOrder] = useState<PreparedOrder | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [confirmedOrderNumber, setConfirmedOrderNumber] = useState('');
  const [unconfirmedPaymentOrder, setUnconfirmedPaymentOrder] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const catalogById = useMemo(() => new Map(catalog.map((p) => [p.id, p])), [catalog]);
  // A line can be paid for only if the product is still live and, when it comes in sizes, a valid size is chosen.
  const sizeOk = (product: Product, size?: string) => product.sizes.length === 0 ? !size : Boolean(size && product.sizes.includes(size));
  const availableItems = items.flatMap((item) => {
    const product = catalogById.get(item.product.id);
    return product && sizeOk(product, item.size) ? [{ ...item, product }] : [];
  });
  const unavailableItems = items.filter((item) => !catalogById.has(item.product.id));
  const needsSizeItems = items.filter((item) => {
    const product = catalogById.get(item.product.id);
    return product && !sizeOk(product, item.size);
  });
  // A reviewed order is priced by the server for exactly these items. If the bag changes afterwards,
  // drop it so the customer re-reviews — they can never pay for a different bag than the one priced.
  const bagSignature = items.map((item) => `${item.id}x${item.qty}`).sort().join(',');
  const lastSignature = useRef(bagSignature);
  useEffect(() => {
    if (lastSignature.current === bagSignature) return;
    lastSignature.current = bagSignature;
    if (confirmedOrderNumber || unconfirmedPaymentOrder || busy) return;
    if (!preparedOrder) return;
    setPreparedOrder(null);
    setError('Your bag changed, so we cleared the reviewed order. Please review again before paying.');
  }, [bagSignature, preparedOrder, confirmedOrderNumber, unconfirmedPaymentOrder, busy]);
  const subtotalPaise = availableItems.reduce((sum, item) => sum + Math.round(item.product.price * 100) * item.qty, 0);
  const step = confirmedOrderNumber ? 3 : preparedOrder ? 1 : 0;

  function readCustomer(form: HTMLFormElement): Customer {
    const f = new FormData(form);
    const saved = addresses.find((a) => a.id === selectedAddressId);
    const email = String(f.get('email') ?? viewer?.email ?? '');
    if (saved) {
      return { name: saved.recipientName, email, phone: saved.phone, line1: saved.line1, line2: [saved.line2, saved.landmark].filter(Boolean).join(', '), city: saved.city, state: saved.state, pincode: saved.pincode };
    }
    return {
      name: String(f.get('name') ?? ''), email, phone: String(f.get('phone') ?? ''), line1: String(f.get('line1') ?? ''),
      line2: String(f.get('line2') ?? ''), city: String(f.get('city') ?? ''), state: String(f.get('state') ?? ''), pincode: String(f.get('pincode') ?? ''),
    };
  }

  async function reviewOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (hydrated && availableItems.length === 0) {
      setError('Your bag is empty. Add at least one item before checking out.');
      return;
    }
    if (unavailableItems.length > 0) {
      setError('Remove the unavailable items from your bag first.');
      return;
    }
    if (needsSizeItems.length > 0) {
      setError('Choose a size for every abaya in your bag first.');
      return;
    }
    if (!checkoutConfigured || busy || unconfirmedPaymentOrder || !hydrated) return;
    const details = readCustomer(event.currentTarget);
    const giftForm = new FormData(event.currentTarget);
    const giftDetails: GiftDetails | null = isGift ? {
      senderName: String(giftForm.get('senderName') ?? '').trim(),
      senderPhone: String(giftForm.get('senderPhone') ?? '').trim(),
      message: String(giftForm.get('giftMessage') ?? '').trim(),
      hidePrices: giftForm.get('hidePrices') === 'on',
    } : null;
    setBusy(true);
    setError('');
    setPreparedOrder(null);
    try {
      const response = await fetch('/api/checkout/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: availableItems.map((item) => ({ id: item.product.id, ...(item.size ? { size: item.size } : {}), quantity: item.qty })),
          expectedSubtotalPaise: subtotalPaise,
          customer: details,
          saveAddress: Boolean(viewer) && selectedAddressId === 'new' && saveAddress && !isGift,
          gift: giftDetails,
        }),
      });
      const result = await response.json() as unknown;
      if (!response.ok) {
        const message = z.object({ error: z.string() }).safeParse(result);
        throw new Error(message.success ? message.data.error : 'Could not prepare your order.');
      }
      const parsed = preparedOrderSchema.safeParse(result);
      if (!parsed.success) throw new Error('The store returned an invalid order summary. Please try again.');
      setCustomer(details);
      setGift(giftDetails);
      setPreparedOrder(parsed.data);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (reviewError) {
      setError(reviewError instanceof Error ? reviewError.message : 'Could not prepare your order.');
    } finally {
      setBusy(false);
    }
  }

  async function startPayment() {
    if (!preparedOrder || !customer || busy || unconfirmedPaymentOrder) return;
    setBusy(true);
    setError('');
    try {
      await loadRazorpayScript();
      if (!window.Razorpay) throw new Error('The secure payment window did not load. Please try again.');
      let paymentResponseReceived = false;
      const order = preparedOrder;
      const securePayment = new window.Razorpay({
        key: order.keyId,
        amount: order.amountPaise,
        currency: 'INR',
        name: 'Zaira Modesty',
        description: `Order ${order.orderNumber}`,
        order_id: order.providerOrderId,
        prefill: { name: customer.name, email: customer.email, contact: customer.phone },
        notes: { order_number: order.orderNumber },
        theme: { color: '#17140F' },
        handler: async (result) => {
          paymentResponseReceived = true;
          try {
            const response = await fetch('/api/checkout/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ orderId: order.orderId, providerOrderId: result.razorpay_order_id, paymentId: result.razorpay_payment_id, signature: result.razorpay_signature }),
            });
            const verification = await response.json() as unknown;
            if (!response.ok) {
              const message = z.object({ error: z.string() }).safeParse(verification);
              throw new Error(message.success ? message.data.error : 'The payment could not be verified.');
            }
            const verified = verifiedPaymentSchema.safeParse(verification);
            if (!verified.success) throw new Error('The payment response could not be verified.');
            setConfirmedOrderNumber(verified.data.orderNumber);
            clearCart();
            setPreparedOrder(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } catch (verificationError) {
            const detail = verificationError instanceof Error ? verificationError.message : 'verification is still pending';
            setUnconfirmedPaymentOrder(order.orderNumber);
            setError(`Payment was submitted, but we could not confirm it yet (${detail}). Please do not pay again — contact the store with order ${order.orderNumber}.`);
          } finally {
            setBusy(false);
          }
        },
        modal: { ondismiss: () => { if (!paymentResponseReceived) setBusy(false); } },
      });
      securePayment.on('payment.failed', (response) => {
        setError(response.error?.description ? `Payment failed: ${response.error.description}. You can try again.` : 'Payment failed. You can try again.');
      });
      securePayment.open();
    } catch (paymentError) {
      setError(paymentError instanceof Error ? paymentError.message : 'Could not open secure checkout.');
      setBusy(false);
    }
  }

  if (confirmedOrderNumber) {
    return (
      <main className="container-x flex min-h-[70vh] items-center justify-center py-16">
        <section className="w-full max-w-lg animate-scale-in rounded-[32px] border border-line bg-white p-8 text-center shadow-soft sm:p-12">
          <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-sage/15 text-sage"><PartyPopper size={34} strokeWidth={1.4} /></span>
          <p className="eyebrow mt-6">Payment verified</p>
          <h1 className="h-display mt-3 text-[44px]">Thank you{customer?.name ? `, ${customer.name.split(' ')[0]}` : ''}!</h1>
          <p className="mt-4 text-[15px] leading-7 text-muted">Your order is confirmed. We&apos;ll pack it with care and keep you posted{customer?.email ? ` at ${customer.email}` : ''}.</p>
          <div className="mt-6 rounded-2xl bg-cream/70 p-4"><p className="text-[12px] uppercase tracking-[.16em] text-muted">Order number</p><p className="mt-1 font-serif text-[26px]">{confirmedOrderNumber}</p></div>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {viewer && <Link href="/account#orders" className="btn-primary">View my orders</Link>}
            <Link href="/collections" className="btn-outline">Continue shopping</Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="container-x py-5 sm:py-10">
      <Link href="/collections" className="hidden sm:inline-flex items-center gap-1 text-[13px] text-muted hover:text-ink"><ChevronLeft size={15} /> Continue shopping</Link>
      <div className="flex flex-wrap items-end justify-between gap-3 sm:mt-4 sm:gap-6">
        <h1 className="h-display text-[38px] sm:text-[60px]">Checkout</h1>
        <ol className="flex items-center gap-1.5 text-[12px] sm:gap-2 sm:text-[13px]">
          {STEPS.map((label, i) => (
            <li key={label} className="flex items-center gap-2">
              <span className={`flex h-7 w-7 items-center justify-center rounded-full text-[12px] transition ${i < step ? 'bg-sage text-white' : i === step ? 'bg-cocoa text-white' : 'bg-cream text-muted'}`}>{i < step ? <Check size={13} /> : i + 1}</span>
              <span className={i === step ? 'text-ink' : 'text-muted'}>{label}</span>
              {i < STEPS.length - 1 && <span className="mx-0.5 h-px w-3 bg-line sm:mx-1 sm:w-6" />}
            </li>
          ))}
        </ol>
      </div>

      {!checkoutConfigured && (
        <div role="status" className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-[13.5px] leading-6 text-amber-900">
          Checkout is not live yet. The store needs Razorpay keys (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET) and the Supabase service-role key on the server.
        </div>
      )}

      <div className="mt-5 grid gap-8 sm:mt-8 lg:grid-cols-[1.25fr_.75fr] lg:gap-12">
        <section>
          {items.length > 0 && (
            <details className="group mb-4 rounded-2xl border border-line bg-white lg:hidden">
              <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 px-4 text-[14px]">
                <span className="flex items-center gap-2 text-cocoa-soft">Order summary · {items.reduce((s, i) => s + i.qty, 0)} items <ChevronDown size={15} className="transition group-open:rotate-180" /></span>
                <span className="font-serif text-[22px] tabular-nums">{moneyPaise(preparedOrder?.amountPaise ?? subtotalPaise)}</span>
              </summary>
              <ul className="divide-y divide-line border-t border-line px-4">
                {items.map((item) => {
                  const product = catalogById.get(item.product.id);
                  return (
                    <li key={item.id} className="flex items-center gap-3 py-3">
                      <img src={product?.image || item.product.image} alt="" className="h-14 w-11 rounded-lg object-cover" />
                      <span className="min-w-0 flex-1 truncate text-[14px]">{product?.name ?? item.product.name}{item.size ? <span className="text-muted"> · Size {item.size}</span> : null} <span className="text-muted">× {item.qty}</span></span>
                      <span className="text-[13.5px] tabular-nums">{product ? moneyPaise(Math.round(product.price * 100) * item.qty) : '—'}</span>
                    </li>
                  );
                })}
              </ul>
            </details>
          )}
          {hydrated && items.length === 0 ? (
            <div className="card p-10 text-center">
              <p className="font-serif text-[28px]">Your bag is empty</p>
              <Link href="/collections" className="btn-primary mt-6">Browse the collection</Link>
            </div>
          ) : (
            <>
              {unavailableItems.length > 0 && (
                <div role="alert" className="mb-5 rounded-2xl border border-clay/30 bg-clay/5 p-4 text-[13.5px] text-clay">
                  Some items in your bag are no longer available:
                  <ul className="mt-2 space-y-1">
                    {unavailableItems.map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-3"><span>{item.product.name}</span><button type="button" onClick={() => removeItem(item.id)} className="underline underline-offset-4">Remove</button></li>
                    ))}
                  </ul>
                </div>
              )}
              {needsSizeItems.length > 0 && (
                <div role="alert" className="mb-5 rounded-2xl border border-clay/30 bg-clay/5 p-4 text-[13.5px] text-clay">
                  Please choose a size for:
                  <ul className="mt-2 space-y-1">
                    {needsSizeItems.map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-3">
                        <span>{item.product.name}</span>
                        <span className="flex gap-3">
                          <Link href={`/products/${item.product.slug}`} className="font-medium underline underline-offset-4">Choose size</Link>
                          <button type="button" onClick={() => removeItem(item.id)} className="underline underline-offset-4">Remove</button>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {preparedOrder && customer ? (
                <div className="animate-fade-up space-y-5">
                  <div className="card p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="eyebrow">Delivering to</p>
                        <p className="mt-3 font-medium">{customer.name} · {customer.phone}</p>
                        <p className="text-[14px] text-muted">{[customer.line1, customer.line2].filter(Boolean).join(', ')}, {customer.city}, {customer.state} {customer.pincode}</p>
                        <p className="mt-1 text-[14px] text-muted">{customer.email}</p>
                        {gift && (
                          <div className="mt-4 rounded-2xl bg-cream/70 p-3 text-[13.5px]">
                            <p className="flex items-center gap-2 font-medium text-clay"><Gift size={15} /> Gift from {gift.senderName}</p>
                            {gift.message && <p className="mt-1 italic text-cocoa-soft">“{gift.message}”</p>}
                            <p className="mt-1 text-muted">{gift.hidePrices ? 'Prices will be left out of the parcel.' : 'Prices may be included in the parcel.'}</p>
                          </div>
                        )}
                      </div>
                      {!unconfirmedPaymentOrder && <button type="button" onClick={() => { setPreparedOrder(null); setError(''); }} className="btn-outline btn-sm">Change</button>}
                    </div>
                  </div>
                  <div className="card p-6">
                    <p className="eyebrow">Order total</p>
                    <dl className="mt-4 space-y-2 text-[14.5px]">
                      <div className="flex justify-between"><dt className="text-muted">Items</dt><dd className="tabular-nums">{moneyPaise(preparedOrder.subtotalPaise)}</dd></div>
                      <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd className="tabular-nums">{preparedOrder.shippingPaise === 0 ? <span className="text-sage">Free</span> : moneyPaise(preparedOrder.shippingPaise)}</dd></div>
                      <div className="flex items-baseline justify-between border-t border-line pt-3"><dt>Total payable</dt><dd className="font-serif text-[32px] tabular-nums">{moneyPaise(preparedOrder.amountPaise)}</dd></div>
                    </dl>
                    {!unconfirmedPaymentOrder && (
                      <button type="button" onClick={startPayment} disabled={busy} className="btn-primary mt-6 h-14 w-full text-[15px]">
                        <Lock size={16} /> {busy ? 'Opening secure payment…' : `Pay ${moneyPaise(preparedOrder.amountPaise)}`}
                      </button>
                    )}
                    <p className="mt-4 flex items-center justify-center gap-2 text-[12.5px] text-muted"><ShieldCheck size={14} /> UPI, cards, net banking & wallets via Razorpay · Order {preparedOrder.orderNumber}</p>
                    <p className="mt-2 text-center text-[12px] leading-5 text-muted">By paying you agree to our <Link href="/policies/terms" className="underline">Terms</Link>, <Link href="/policies/refunds" className="underline">Returns &amp; refunds</Link> and <Link href="/policies/shipping" className="underline">Shipping</Link> policies.</p>
                  </div>
                </div>
              ) : (
                <form id="checkout-details" onSubmit={reviewOrder} className="space-y-5">
                  {!viewer && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cream/70 p-4 text-[14px]">
                      <span className="flex items-center gap-2 text-cocoa-soft"><UserRound size={16} /> Sign in to use saved addresses and track your order.</span>
                      <Link href="/login?next=/checkout" className="btn-outline btn-sm">Sign in with Google</Link>
                    </div>
                  )}

                  <div className="card p-5 sm:p-6">
                    <p className="eyebrow">Contact</p>
                    <label className="label mt-4">Email for order updates
                      <input required type="email" name="email" autoComplete="email" defaultValue={viewer?.email} maxLength={254} className="field" />
                    </label>
                  </div>

                  <div className={`card p-5 transition sm:p-6 ${isGift ? 'ring-1 ring-clay/40' : ''}`}>
                    <label className="flex cursor-pointer items-center justify-between gap-4">
                      <span className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-cream text-clay"><Gift size={18} /></span>
                        <span><span className="block text-[15px] text-ink">This is a gift</span><span className="block text-[12.5px] text-muted">Send it to someone else, with a note</span></span>
                      </span>
                      <input type="checkbox" checked={isGift} onChange={(e) => { setIsGift(e.target.checked); if (e.target.checked) setSelectedAddressId('new'); }} className="peer sr-only" />
                      <span aria-hidden="true" className={`relative h-7 w-12 shrink-0 rounded-full transition ${isGift ? 'bg-clay' : 'bg-line'}`}>
                        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${isGift ? 'left-6' : 'left-1'}`} />
                      </span>
                    </label>
                    {isGift && (
                      <div className="mt-5 grid animate-fade-in gap-4 sm:grid-cols-2">
                        <label className="label">Your name<input required name="senderName" defaultValue={viewer?.name} maxLength={120} className="field" /></label>
                        <label className="label">Your phone<input required type="tel" name="senderPhone" inputMode="tel" pattern="[+]?[0-9]{10,15}" defaultValue={viewer?.phone} maxLength={16} className="field" /></label>
                        <label className="label sm:col-span-2">Gift note <span className="text-muted">(optional — we’ll write it on a card)</span>
                          <textarea name="giftMessage" rows={3} maxLength={300} placeholder="Eid Mubarak, Ammi! Love, Sara" className="field" />
                        </label>
                        <label className="flex items-center gap-2 text-[13.5px] text-cocoa-soft sm:col-span-2">
                          <input type="checkbox" name="hidePrices" defaultChecked className="h-4 w-4 accent-clay" /> Don’t include prices in the parcel
                        </label>
                      </div>
                    )}
                  </div>

                  <div className="card p-5 sm:p-6">
                    <p className="eyebrow">{isGift ? 'Who is it going to?' : 'Delivery address'}</p>
                    {addresses.length > 0 && (
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        {addresses.map((a) => (
                          <label key={a.id} className={`cursor-pointer rounded-2xl border p-4 text-[13.5px] transition ${selectedAddressId === a.id ? 'border-cocoa bg-cream/50 ring-1 ring-cocoa' : 'border-line hover:border-taupe'}`}>
                            <input type="radio" name="addressChoice" className="sr-only" checked={selectedAddressId === a.id} onChange={() => setSelectedAddressId(a.id)} />
                            <span className="flex items-center gap-2 font-medium text-ink"><MapPin size={14} /> {a.label}{a.isDefault && <span className="text-[11px] font-normal text-clay">Default</span>}</span>
                            <span className="mt-1 block text-cocoa-soft">{a.recipientName} · {a.phone}</span>
                            <span className="block text-muted">{a.line1}, {a.city} {a.pincode}</span>
                          </label>
                        ))}
                        <label className={`flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed p-4 text-[13.5px] transition ${selectedAddressId === 'new' ? 'border-cocoa bg-cream/50 text-ink' : 'border-taupe text-muted hover:text-ink'}`}>
                          <input type="radio" name="addressChoice" className="sr-only" checked={selectedAddressId === 'new'} onChange={() => setSelectedAddressId('new')} />
                          <Plus size={15} /> New address
                        </label>
                      </div>
                    )}
                    {selectedAddressId === 'new' && (
                      <div className="mt-5 grid animate-fade-in gap-4 sm:grid-cols-2">
                        <label className="label sm:col-span-2">{isGift ? 'Recipient’s full name' : 'Full name'}<input key={`n-${isGift}`} required name="name" autoComplete={isGift ? 'off' : 'name'} defaultValue={isGift ? '' : viewer?.name} maxLength={120} className="field" /></label>
                        <label className="label sm:col-span-2">{isGift ? 'Recipient’s phone (for the courier)' : 'Phone'}<input key={`p-${isGift}`} required type="tel" name="phone" autoComplete={isGift ? 'off' : 'tel'} inputMode="tel" pattern="[+]?[0-9]{10,15}" defaultValue={isGift ? '' : viewer?.phone} maxLength={16} placeholder="10-digit mobile number" className="field" /></label>
                        <label className="label sm:col-span-2">House / flat, street<input required name="line1" autoComplete="address-line1" maxLength={240} className="field" /></label>
                        <label className="label sm:col-span-2">Area, landmark <span className="text-muted">(optional)</span><input name="line2" autoComplete="address-line2" maxLength={240} className="field" /></label>
                        <label className="label">City<input required name="city" autoComplete="address-level2" maxLength={100} className="field" /></label>
                        <label className="label">PIN code<input required name="pincode" inputMode="numeric" autoComplete="postal-code" pattern="[0-9]{6}" maxLength={6} className="field" /></label>
                        <label className="label sm:col-span-2">State
                          <select required name="state" defaultValue="" autoComplete="address-level1" className="field">
                            <option value="" disabled>Select state</option>
                            {INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}
                          </select>
                        </label>
                        {viewer && !isGift && (
                          <label className="flex items-center gap-2 text-[13.5px] text-cocoa-soft sm:col-span-2">
                            <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} className="h-4 w-4 accent-clay" /> Save this address to my profile
                          </label>
                        )}
                      </div>
                    )}
                  </div>

                  <button type="submit" disabled={!checkoutConfigured || busy || Boolean(unconfirmedPaymentOrder) || availableItems.length === 0 || unavailableItems.length > 0} className="btn-primary h-14 w-full text-[15px]">
                    {busy ? 'Checking delivery…' : 'Continue to review'}
                  </button>
                </form>
              )}
              {error && <p role="alert" className="mt-4 rounded-2xl border border-clay/30 bg-clay/5 p-4 text-[13.5px] leading-6 text-clay">{error}</p>}
            </>
          )}
        </section>

        <aside className="hidden h-fit rounded-[28px] bg-white p-6 shadow-soft lg:sticky lg:top-24 lg:block">
          <h2 className="font-serif text-[26px]">Order summary</h2>
          <ul className="mt-4 divide-y divide-line">
            {items.map((item) => {
              const product = catalogById.get(item.product.id);
              return (
                <li key={item.id} className="flex items-center gap-3 py-3">
                  <span className="relative shrink-0">
                    <img src={product?.image || item.product.image} alt="" className="h-16 w-12 rounded-lg object-cover" />
                    <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-cocoa px-1 text-[11px] text-white">{item.qty}</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-serif text-[17px]">{product?.name ?? item.product.name}</p>
                    <p className="text-[12px] text-muted">{product ? (item.size ? `Size ${item.size}` : product.category) : 'No longer available'}</p>
                  </div>
                  <p className="text-[14px] tabular-nums">{product ? moneyPaise(Math.round(product.price * 100) * item.qty) : '—'}</p>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 space-y-2 border-t border-line pt-4 text-[14px]">
            <div className="flex justify-between"><span className="text-muted">Subtotal</span><span className="tabular-nums">{moneyPaise(subtotalPaise)}</span></div>
            <div className="flex justify-between"><span className="text-muted">Delivery</span><span>{preparedOrder ? (preparedOrder.shippingPaise ? moneyPaise(preparedOrder.shippingPaise) : 'Free') : 'Calculated next'}</span></div>
            <div className="flex items-baseline justify-between pt-2"><span>Total</span><span className="font-serif text-[28px] tabular-nums">{moneyPaise(preparedOrder?.amountPaise ?? subtotalPaise)}</span></div>
          </div>
          <p className="mt-4 flex items-center gap-2 text-[12.5px] text-muted"><Lock size={13} /> Secure, encrypted payment by Razorpay</p>
        </aside>
      </div>
    </main>
  );
}
