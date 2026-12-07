'use client';

import Link from 'next/link';
import { useMemo, useState, type FormEvent } from 'react';
import { z } from 'zod';
import { useCart } from '@/components/cart-provider';
import type { Product } from '@/lib/products';

const money = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const preparedOrderSchema = z.object({
  keyId: z.string(),
  providerOrderId: z.string(),
  orderId: z.string().uuid(),
  orderNumber: z.string(),
  subtotalPaise: z.number().int(),
  amountPaise: z.number().int(),
  shippingPaise: z.number().int(),
  items: z.array(z.object({
    id: z.string(),
    name: z.string(),
    unitPricePaise: z.number().int(),
    quantity: z.number().int(),
  })),
});

const verifiedPaymentSchema = z.object({
  orderNumber: z.string(),
  confirmed: z.literal(true),
});

type PreparedOrder = z.infer<typeof preparedOrderSchema>;
type RazorpayPaymentResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};
type RazorpayOptions = {
  key: string;
  amount: number;
  currency: 'INR';
  name: string;
  description: string;
  order_id: string;
  prefill: { name: string; email: string; contact: string };
  theme: { color: string };
  handler: (response: RazorpayPaymentResponse) => void;
  modal: { ondismiss: () => void };
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void };
  }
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
      script.onerror = () => {
        razorpayScriptPromise = null;
        reject(new Error('Could not load the secure payment window. Check your connection and try again.'));
      };
      document.body.appendChild(script);
    });
  }
  return razorpayScriptPromise;
}

export default function DraftCheckout({
  catalog,
  checkoutConfigured,
}: {
  catalog: Product[];
  checkoutConfigured: boolean;
}) {
  const { items, clearCart, removeItem } = useCart();
  const [preparedOrder, setPreparedOrder] = useState<PreparedOrder | null>(null);
  const [confirmedOrderNumber, setConfirmedOrderNumber] = useState('');
  const [unconfirmedPaymentOrder, setUnconfirmedPaymentOrder] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const catalogById = useMemo(() => new Map(catalog.map((product) => [product.id, product])), [catalog]);
  const availableItems = items.flatMap((item) => {
    const product = catalogById.get(item.id);
    return product ? [{ ...item, product }] : [];
  });
  const unavailableItems = items.filter((item) => !catalogById.has(item.id));
  const subtotalPaise = availableItems.reduce((sum, item) => sum + Math.round(item.product.price * 100) * item.qty, 0);

  async function reviewOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!checkoutConfigured || busy || unconfirmedPaymentOrder || availableItems.length === 0 || unavailableItems.length > 0) return;
    setBusy(true);
    setError('');
    setPreparedOrder(null);
    const data = new FormData(event.currentTarget);
    const payload = {
      items: availableItems.map((item) => ({ id: item.id, quantity: item.qty })),
      expectedSubtotalPaise: subtotalPaise,
      customer: {
        name: data.get('name'),
        email: data.get('email'),
        phone: data.get('phone'),
        line1: data.get('line1'),
        city: data.get('city'),
        state: data.get('state'),
        pincode: data.get('pincode'),
      },
    };

    try {
      const response = await fetch('/api/checkout/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json() as unknown;
      if (!response.ok) {
        const message = z.object({ error: z.string() }).safeParse(result);
        throw new Error(message.success ? message.data.error : 'Could not prepare your order.');
      }
      const parsed = preparedOrderSchema.safeParse(result);
      if (!parsed.success) throw new Error('The store returned an invalid order summary. Please try again.');
      setPreparedOrder(parsed.data);
    } catch (reviewError) {
      setError(reviewError instanceof Error ? reviewError.message : 'Could not prepare your order.');
    } finally {
      setBusy(false);
    }
  }

  async function startPayment() {
    if (!preparedOrder || busy || unconfirmedPaymentOrder) return;
    setBusy(true);
    setError('');
    try {
      await loadRazorpayScript();
      if (!window.Razorpay) throw new Error('The secure payment window did not load. Please try again.');
      const customerForm = document.querySelector<HTMLFormElement>('#checkout-details');
      if (!customerForm) throw new Error('Your contact details are missing. Review checkout again.');
      const data = new FormData(customerForm);
      const customer = {
        name: String(data.get('name') ?? ''),
        email: String(data.get('email') ?? ''),
        contact: String(data.get('phone') ?? ''),
      };

      let paymentResponseReceived = false;
      const securePayment = new window.Razorpay({
        key: preparedOrder.keyId,
        amount: preparedOrder.amountPaise,
        currency: 'INR',
        name: 'ZAIRA Modesty',
        description: `${preparedOrder.items.length} item order`,
        order_id: preparedOrder.providerOrderId,
        prefill: customer,
        theme: { color: '#765746' },
        handler: async (result) => {
          paymentResponseReceived = true;
          try {
            const response = await fetch('/api/checkout/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                orderId: preparedOrder.orderId,
                providerOrderId: result.razorpay_order_id,
                paymentId: result.razorpay_payment_id,
                signature: result.razorpay_signature,
              }),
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
          } catch (verificationError) {
            const detail = verificationError instanceof Error ? verificationError.message : 'verification is still pending';
            setUnconfirmedPaymentOrder(preparedOrder.orderNumber);
            setError(`Payment was submitted, but we could not confirm it yet (${detail}). Do not pay again. Contact the store with order ${preparedOrder.orderNumber}.`);
          } finally {
            setBusy(false);
          }
        },
        modal: { ondismiss: () => { if (!paymentResponseReceived) setBusy(false); } },
      });
      securePayment.open();
    } catch (paymentError) {
      setError(paymentError instanceof Error ? paymentError.message : 'Could not open secure checkout.');
      setBusy(false);
    }
  }

  if (confirmedOrderNumber) {
    return (
      <main className="min-h-screen bg-[#fbf8f3] px-5 py-16 text-[#342a24]">
        <section className="mx-auto max-w-xl border border-[#e8dfd4] bg-white p-7 text-center sm:p-10">
          <p className="section-kicker">Payment verified</p>
          <h1 className="mt-3 font-serif text-4xl">Your order is confirmed.</h1>
          <p className="mt-4 text-sm leading-6 text-[#786c62]">We have received your payment and recorded your order. The store will contact you about delivery if needed.</p>
          <p className="mt-6 border-y border-[#eee8e2] py-4 text-xs">Order number <strong className="block pt-1 text-base">{confirmedOrderNumber}</strong></p>
          <Link href="/" className="button-primary mt-7 inline-flex">Continue shopping</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#fbf8f3] text-[#342a24]">
      <header className="border-b border-[#e8dfd4] px-5 py-5 sm:px-8">
        <div className="mx-auto flex max-w-[1080px] items-center justify-between">
          <Link href="/" className="font-serif text-xl tracking-[.16em]">ZAIRA <span className="text-[9px] uppercase tracking-[.3em]">Modesty</span></Link>
          <span className="text-[9px] uppercase tracking-[.16em] text-[#8b8179]">Secure checkout</span>
        </div>
      </header>

      <div className="mx-auto max-w-[1080px] px-5 py-9 sm:px-8 md:py-14">
        <Link href="/" className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[.13em] text-[#786c62]">← Continue shopping</Link>
        <div className="mt-7 grid gap-8 lg:grid-cols-[1.2fr_.8fr] lg:gap-12">
          <section>
            <p className="section-kicker">Your details</p>
            <h1 className="mt-2 font-serif text-4xl">Checkout</h1>
            {!checkoutConfigured && (
              <div role="status" className="mt-5 border border-[#e5cdbb] bg-[#f7efe7] p-4 text-xs leading-5 text-[#6d5747]">
                Checkout is not active yet. The store owner must configure Supabase, Razorpay test keys, a signed payment webhook, and delivery rules before taking orders.
              </div>
            )}
            {items.length === 0 ? (
              <div className="mt-6 border border-[#e8e2dc] bg-white p-6 text-sm text-[#786c62]">
                Your bag is empty. <Link href="/collections" className="underline underline-offset-4">Browse published items</Link>.
              </div>
            ) : (
              <>
                {unavailableItems.length > 0 && (
                  <div role="alert" className="mt-5 border border-[#e5cdbb] bg-[#fff7f2] p-4 text-xs leading-5 text-[#6d5747]">
                    Some bag items are no longer published. Remove them before continuing.
                    <ul className="mt-2 space-y-1">
                      {unavailableItems.map((item) => (
                        <li key={item.id} className="flex items-center justify-between gap-3">
                          <span>{item.product.name}</span>
                          <button type="button" onClick={() => removeItem(item.id)} className="underline underline-offset-4">Remove</button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <form id="checkout-details" className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={reviewOrder} onChange={() => { setPreparedOrder(null); setError(''); }}>
                  <label className="text-[10px] uppercase tracking-[.12em] text-[#786d64] sm:col-span-2">Full name<input required name="name" autoComplete="name" maxLength={120} className="mt-2 block w-full border border-[#ded5cd] bg-white p-3 text-sm normal-case tracking-normal outline-none focus:border-[#9a6554]" /></label>
                  <label className="text-[10px] uppercase tracking-[.12em] text-[#786d64]">Email address<input required type="email" name="email" autoComplete="email" maxLength={254} className="mt-2 block w-full border border-[#ded5cd] bg-white p-3 text-sm normal-case tracking-normal outline-none focus:border-[#9a6554]" /></label>
                  <label className="text-[10px] uppercase tracking-[.12em] text-[#786d64]">Phone number<input required type="tel" name="phone" autoComplete="tel" inputMode="tel" pattern="[+]?[0-9]{10,15}" maxLength={16} className="mt-2 block w-full border border-[#ded5cd] bg-white p-3 text-sm normal-case tracking-normal outline-none focus:border-[#9a6554]" /></label>
                  <label className="text-[10px] uppercase tracking-[.12em] text-[#786d64] sm:col-span-2">Street address<input required name="line1" autoComplete="street-address" maxLength={240} className="mt-2 block w-full border border-[#ded5cd] bg-white p-3 text-sm normal-case tracking-normal outline-none focus:border-[#9a6554]" /></label>
                  <label className="text-[10px] uppercase tracking-[.12em] text-[#786d64]">City<input required name="city" autoComplete="address-level2" maxLength={100} className="mt-2 block w-full border border-[#ded5cd] bg-white p-3 text-sm normal-case tracking-normal outline-none focus:border-[#9a6554]" /></label>
                  <label className="text-[10px] uppercase tracking-[.12em] text-[#786d64]">State<input required name="state" autoComplete="address-level1" maxLength={100} className="mt-2 block w-full border border-[#ded5cd] bg-white p-3 text-sm normal-case tracking-normal outline-none focus:border-[#9a6554]" /></label>
                  <label className="text-[10px] uppercase tracking-[.12em] text-[#786d64] sm:col-span-2">PIN code<input required name="pincode" inputMode="numeric" autoComplete="postal-code" pattern="[0-9]{6}" maxLength={6} className="mt-2 block w-full border border-[#ded5cd] bg-white p-3 text-sm normal-case tracking-normal outline-none focus:border-[#9a6554]" /></label>
                  <button type="submit" disabled={!checkoutConfigured || busy || Boolean(preparedOrder) || Boolean(unconfirmedPaymentOrder) || availableItems.length === 0 || unavailableItems.length > 0} className="mt-2 bg-[#3a3028] px-5 py-4 text-[9px] uppercase tracking-[.17em] text-white disabled:opacity-50 sm:col-span-2">
                    {busy ? 'Preparing secure checkout…' : preparedOrder ? 'Order reviewed below' : 'Review order and delivery fee'}
                  </button>
                </form>
                {preparedOrder && (
                  <section aria-label="Final order total" className="mt-5 border border-[#d9c7b8] bg-white p-5">
                    <h2 className="font-serif text-2xl">Review your order</h2>
                    <div className="mt-3 flex justify-between text-xs"><span>Items</span><span>{money(preparedOrder.subtotalPaise)}</span></div>
                    <div className="mt-2 flex justify-between text-xs"><span>Delivery</span><span>{preparedOrder.shippingPaise === 0 ? 'Free' : money(preparedOrder.shippingPaise)}</span></div>
                    <div className="mt-3 flex justify-between border-t border-[#eee8e2] pt-3 text-sm font-medium"><span>Total payable</span><span>{money(preparedOrder.amountPaise)}</span></div>
                    {!unconfirmedPaymentOrder && (
                      <button type="button" onClick={startPayment} disabled={busy} className="mt-5 w-full bg-[#3a3028] px-5 py-4 text-[9px] uppercase tracking-[.17em] text-white disabled:opacity-50">
                        {busy ? 'Opening secure payment…' : `Pay ${money(preparedOrder.amountPaise)} securely`}
                      </button>
                    )}
                    <p className="mt-3 text-[10px] leading-5 text-[#8b8179]">Order {preparedOrder.orderNumber}. Your order is confirmed only after Razorpay reports a captured and verified payment.</p>
                  </section>
                )}
                {error && <p role="alert" className="mt-4 border border-[#e5c4ba] bg-[#fff7f4] p-3 text-xs leading-5 text-[#8d3f32]">{error}</p>}
              </>
            )}
          </section>

          <aside className="h-fit border border-[#e8e2dc] bg-white p-5 sm:p-7">
            <h2 className="font-serif text-2xl">Order summary</h2>
            {items.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#786c62]">There are no items to check out.</p>
            ) : (
              <div className="mt-5 divide-y divide-[#eee8e2]">
                {items.map((item) => {
                  const product = catalogById.get(item.id);
                  return (
                    <div key={item.id} className="flex items-center gap-3 py-4">
                      <img src={product?.image || item.product.image} alt="" className="h-16 w-12 object-cover" />
                      <div className="min-w-0 flex-1">
                        <p className="font-serif text-sm">{product?.name ?? item.product.name}</p>
                        <p className="mt-1 text-[10px] text-[#786c62]">{product ? `Qty ${item.qty}` : 'No longer available'}</p>
                      </div>
                      <p className="text-xs">{product ? money(Math.round(product.price * 100) * item.qty) : '—'}</p>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="mt-5 flex justify-between border-t border-[#eee8e2] pt-5 text-sm"><span>Items subtotal</span><span>{money(subtotalPaise)}</span></div>
            <p className="mt-2 text-[10px] leading-5 text-[#8b8179]">Delivery is calculated from the store’s active PIN-code rules and shown before payment.</p>
          </aside>
        </div>
      </div>
    </main>
  );
}
