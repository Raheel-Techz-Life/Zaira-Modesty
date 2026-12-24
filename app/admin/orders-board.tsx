'use client';
/* eslint-disable @next/next/no-img-element */

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, ChevronDown, Copy, Gift, MessageCircle, PackageCheck, Phone, Truck } from 'lucide-react';
import { moneyPaise } from '@/lib/products';
import { updateOrder } from './actions/orders';
import { unwrap } from '@/lib/action-result';

export type AdminOrderItem = { name: string; size?: string; quantity: number; unitPricePaise: number; image: string };
export type AdminOrderGift = { from: string; phone: string; message: string; hidePrices: boolean };
export type AdminOrder = {
  id: string; orderNumber: string; status: string; paymentStatus: string; totalPaise: number; shippingPaise: number;
  createdAt: string; trackingUrl: string; registered: boolean;
  to: { name: string; phone: string; email: string; line1: string; line2: string; city: string; state: string; pincode: string };
  gift: AdminOrderGift | null;
  items: AdminOrderItem[];
};

/** The four steps she works through, in order. "Unpaid" are abandoned checkouts — never packed. */
export const ORDER_STAGES = [
  { id: 'pack', label: 'To pack', statuses: ['confirmed'], empty: 'Nothing to pack. New paid orders land here.' },
  { id: 'send', label: 'To send', statuses: ['packed'], empty: 'Nothing waiting for the courier.' },
  { id: 'way', label: 'On the way', statuses: ['shipped'], empty: 'No parcels on the way.' },
  { id: 'done', label: 'Done', statuses: ['delivered', 'cancelled', 'refunded'], empty: 'Delivered orders show up here.' },
] as const;
export type StageId = (typeof ORDER_STAGES)[number]['id'];

export const isPaid = (o: AdminOrder) => o.paymentStatus === 'paid' || o.paymentStatus === 'refunded';
export function stageCount(orders: AdminOrder[], stage: StageId) {
  const s = ORDER_STAGES.find((x) => x.id === stage)!;
  return orders.filter((o) => isPaid(o) && (s.statuses as readonly string[]).includes(o.status)).length;
}

const NEXT_STEP: Record<string, { to: string; label: string; icon: typeof Check } | undefined> = {
  confirmed: { to: 'packed', label: 'Mark as packed', icon: PackageCheck },
  packed: { to: 'shipped', label: 'Handed to courier', icon: Truck },
  shipped: { to: 'delivered', label: 'Mark as delivered', icon: Check },
};

function timeAgo(iso: string) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 60) return `${Math.max(mins, 1)} min ago`;
  if (mins < 60 * 24) return `${Math.round(mins / 60)} h ago`;
  const days = Math.round(mins / 1440);
  return days === 1 ? 'yesterday' : days < 7 ? `${days} days ago` : new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function addressText(o: AdminOrder) {
  const t = o.to;
  return [t.name, [t.line1, t.line2].filter(Boolean).join(', '), `${t.city}, ${t.state} ${t.pincode}`, `Phone: ${t.phone}`].join('\n');
}

function OrderCard({ order }: { order: AdminOrder }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [askTracking, setAskTracking] = useState(false);
  const [tracking, setTracking] = useState(order.trackingUrl);
  const [more, setMore] = useState(false);
  const next = isPaid(order) ? NEXT_STEP[order.status] : undefined;
  const wa = order.to.phone.replace(/[^0-9]/g, '');
  const waNumber = wa.length === 10 ? `91${wa}` : wa;
  const count = order.items.reduce((n, i) => n + i.quantity, 0);

  async function move(status: string, trackingUrl?: string) {
    setBusy(true);
    setError('');
    try {
      unwrap(await updateOrder({ id: order.id, status, trackingUrl }));
      setAskTracking(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t update the order.');
    } finally {
      setBusy(false);
    }
  }

  async function copyAddress() {
    try { await navigator.clipboard.writeText(addressText(order)); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ }
  }

  return (
    <article className="overflow-hidden rounded-[24px] bg-white shadow-soft">
      <div className="flex items-start justify-between gap-3 px-4 pt-4">
        <div className="min-w-0">
          <p className="truncate text-[17px] font-medium text-ink">{order.to.name}</p>
          <p className="text-[12.5px] text-muted">{order.orderNumber} · {timeAgo(order.createdAt)} · {count} {count === 1 ? 'item' : 'items'}</p>
        </div>
        <p className="shrink-0 text-[18px] font-medium tabular-nums">{moneyPaise(order.totalPaise)}</p>
      </div>

      {!isPaid(order) && (
        <p className="mx-4 mt-3 rounded-xl bg-amber-50 px-3 py-2 text-[13px] text-amber-900">Payment not completed — don’t pack this.</p>
      )}

      {order.gift && (
        <div className="mx-4 mt-3 rounded-2xl border border-clay/25 bg-clay/5 p-3 text-[13.5px]">
          <p className="flex items-center gap-2 font-medium text-clay"><Gift size={16} /> Gift from {order.gift.from}</p>
          {order.gift.message && <p className="mt-1.5 rounded-xl bg-white px-3 py-2 italic text-ink">Write on the card: “{order.gift.message}”</p>}
          {order.gift.hidePrices && <p className="mt-1.5 font-medium text-clay">Don’t put any bill or price tags in the parcel.</p>}
        </div>
      )}

      <ul className="mt-3 space-y-2 px-4">
        {order.items.map((item, i) => (
          <li key={i} className="flex items-center gap-3">
            {item.image
              ? <img src={item.image} alt="" className="h-12 w-10 shrink-0 rounded-lg object-cover" />
              : <span className="h-12 w-10 shrink-0 rounded-lg bg-cream" />}
            <span className="min-w-0 flex-1 text-[14px] leading-5">{item.name}{item.size && <span className="ml-1.5 inline-block rounded-md bg-cocoa px-1.5 py-0.5 align-middle text-[11.5px] font-medium text-ivory">Size {item.size}</span>}</span>
            <span className="shrink-0 rounded-full bg-cream px-2.5 py-0.5 text-[13px] font-medium">× {item.quantity}</span>
          </li>
        ))}
      </ul>

      <div className="mx-4 mt-3 rounded-2xl bg-ivory p-3 text-[13.5px] leading-5">
        <p className="text-[11px] uppercase tracking-[.14em] text-muted">Send to</p>
        <p className="mt-1 whitespace-pre-line text-cocoa-soft">{[order.to.line1, order.to.line2].filter(Boolean).join(', ')}{'\n'}{order.to.city}, {order.to.state} {order.to.pincode}</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <button type="button" onClick={copyAddress} className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-line bg-white text-[12.5px]">{copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy'}</button>
          <a href={`tel:${order.to.phone}`} className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-line bg-white text-[12.5px]"><Phone size={14} /> Call</a>
          <a href={`https://wa.me/${waNumber}`} target="_blank" rel="noreferrer" className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-line bg-white text-[12.5px]"><MessageCircle size={14} /> WhatsApp</a>
        </div>
        {order.gift && <p className="mt-2 text-[12px] text-muted">Ordered by {order.gift.from} · {order.gift.phone}</p>}
      </div>

      <div className="p-4">
        {askTracking ? (
          <div className="space-y-2">
            <label className="label">Tracking link <span className="text-muted">(optional — the customer sees it)</span>
              <input value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="https://…" inputMode="url" className="field" />
            </label>
            <div className="flex gap-2">
              <button type="button" disabled={busy} onClick={() => move('shipped', tracking)} className="btn-primary h-12 flex-1">{busy ? 'Saving…' : 'Mark as sent'}</button>
              <button type="button" onClick={() => setAskTracking(false)} className="btn-outline h-12">Back</button>
            </div>
          </div>
        ) : next ? (
          <button type="button" disabled={busy} onClick={() => (next.to === 'shipped' ? setAskTracking(true) : move(next.to))}
            className="btn-primary h-12 w-full text-[15px]">
            <next.icon size={17} /> {busy ? 'Saving…' : next.label}
          </button>
        ) : (
          <p className="text-center text-[13.5px] capitalize text-muted">{isPaid(order) ? order.status : 'Waiting for payment'}{order.trackingUrl && <> · <a href={order.trackingUrl} target="_blank" rel="noreferrer" className="text-clay underline">tracking</a></>}</p>
        )}
        {error && <p className="mt-2 text-[13px] text-clay">{error}</p>}

        <button type="button" onClick={() => setMore((v) => !v)} className="mx-auto mt-3 flex items-center gap-1 text-[12.5px] text-muted">
          More <ChevronDown size={13} className={more ? 'rotate-180' : ''} />
        </button>
        {more && (
          <div className="mt-3 space-y-3 border-t border-line pt-3 text-[13px]">
            <ul className="space-y-1 text-muted">
              {order.items.map((i, idx) => <li key={idx} className="flex justify-between"><span>{i.name}{i.size ? ` (size ${i.size})` : ''} × {i.quantity}</span><span className="tabular-nums">{moneyPaise(i.unitPricePaise * i.quantity)}</span></li>)}
              <li className="flex justify-between"><span>Delivery</span><span>{order.shippingPaise ? moneyPaise(order.shippingPaise) : 'Free'}</span></li>
              <li className="flex justify-between"><span>Email</span><span className="truncate pl-4">{order.to.email}</span></li>
            </ul>
            <p className="text-[12px] text-muted">Change the status by hand (e.g. if something went wrong):</p>
            <div className="flex flex-wrap gap-1.5">
              {['confirmed', 'packed', 'shipped', 'delivered', 'cancelled', 'refunded'].map((s) => (
                <button key={s} type="button" disabled={busy || s === order.status} onClick={() => move(s)}
                  className={`rounded-full border px-3 py-1.5 capitalize ${s === order.status ? 'border-cocoa bg-cocoa text-white' : 'border-line bg-white'}`}>
                  {s === 'confirmed' ? 'to pack' : s}
                </button>
              ))}
            </div>
            <p className="text-[12px] text-muted">Refunds are made in the Razorpay dashboard; marking “refunded” here only records it.</p>
          </div>
        )}
      </div>
    </article>
  );
}

export default function OrdersBoard({ orders, stage, onStage }: { orders: AdminOrder[]; stage: StageId; onStage: (s: StageId) => void }) {
  const [showUnpaid, setShowUnpaid] = useState(false);
  const current = ORDER_STAGES.find((s) => s.id === stage)!;
  const visible = orders.filter((o) => isPaid(o) && (current.statuses as readonly string[]).includes(o.status));
  const unpaid = orders.filter((o) => !isPaid(o));

  return (
    <div>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {ORDER_STAGES.map((s) => {
          const n = stageCount(orders, s.id);
          return (
            <button key={s.id} type="button" onClick={() => onStage(s.id)}
              className={`flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] transition ${stage === s.id ? 'bg-cocoa text-ivory' : 'bg-white text-cocoa-soft'}`}>
              {s.label}
              {n > 0 && s.id !== 'done' && <span className={`rounded-full px-1.5 text-[12px] ${stage === s.id ? 'bg-white/20' : 'bg-clay text-white'}`}>{n}</span>}
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visible.map((o) => <OrderCard key={o.id} order={o} />)}
      </div>
      {visible.length === 0 && <p className="mt-4 rounded-[24px] bg-white p-10 text-center text-[14.5px] text-muted">{current.empty}</p>}

      {unpaid.length > 0 && (
        <div className="mt-8">
          <button type="button" onClick={() => setShowUnpaid((v) => !v)} className="flex items-center gap-1 text-[13px] text-muted">
            {unpaid.length} unfinished {unpaid.length === 1 ? 'checkout' : 'checkouts'} (not paid) <ChevronDown size={14} className={showUnpaid ? 'rotate-180' : ''} />
          </button>
          {showUnpaid && <div className="mt-3 grid gap-4 opacity-80 md:grid-cols-2 xl:grid-cols-3">{unpaid.slice(0, 20).map((o) => <OrderCard key={o.id} order={o} />)}</div>}
        </div>
      )}
    </div>
  );
}
