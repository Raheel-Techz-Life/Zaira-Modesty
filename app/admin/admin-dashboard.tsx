'use client';
/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useMemo, useState, type FormEvent } from 'react';
import {
  Check, AlertTriangle, ArrowUpRight, Bot, CheckCircle2, Eye, EyeOff, Gift, Home, IndianRupee, LayoutDashboard, LogOut,
  MapPin, Package, PackageCheck, Pencil, Plus, Search, ShoppingBag, Star, Trash2, Truck, XCircle,
} from 'lucide-react';
import Avatar from '@/components/avatar';
import ProductEditor from './product-form';
import ProductAssistant from './product-assistant';
import StorefrontEditor from './storefront-editor';
import CustomerReviewCard from './customer-review-card';
import { deleteProduct, setProductStock, signOutAdmin, toggleProductPublished } from './actions/products';
import { updateOrder } from './actions/orders';
import { addShippingRule, deleteShippingRule } from './actions/delivery';
import { PRODUCT_KINDS, moneyPaise, money, type Product, type ProductKind } from '@/lib/products';
import type { Viewer } from '@/lib/auth';
import type { StorefrontContent } from '@/lib/storefront-content';

export type AdminProduct = Product & { active: boolean; featured: boolean };
export type AdminOrder = {
  id: string; orderNumber: string; status: string; paymentStatus: string; totalPaise: number; shippingPaise: number;
  createdAt: string; trackingUrl: string; address: Record<string, string>; registered: boolean;
  items: { name: string; quantity: number; unitPricePaise: number }[];
};
export type AdminReview = { id: string; productName: string; rating: number; published: boolean; createdAt: string; imageUrl: string };
export type ShippingRule = { id: string; pincode: string; state: string; city: string; feePaise: number; active: boolean };

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'delivery', label: 'Delivery', icon: Truck },
  { id: 'reviews', label: 'Photo reviews', icon: Star },
  { id: 'homepage', label: 'Homepage', icon: Home },
  { id: 'assistant', label: 'AI assistant', icon: Bot },
] as const;

const ORDER_STATUSES = ['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled', 'refunded'];
const STATUS_TONE: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800', confirmed: 'bg-blue-50 text-blue-700', packed: 'bg-violet-50 text-violet-700',
  shipped: 'bg-clay/10 text-clay', delivered: 'bg-sage/15 text-sage', cancelled: 'bg-muted/10 text-muted', refunded: 'bg-muted/10 text-muted',
};

function useError() {
  const [error, setError] = useState('');
  return { error, setError, run: async (fn: () => Promise<unknown>) => { setError(''); try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); } } };
}

/* ---------------- Overview ---------------- */
function Overview({ products, orders, rules, go, flags }: { products: AdminProduct[]; orders: AdminOrder[]; rules: ShippingRule[]; go: (tab: string) => void; flags: Record<string, boolean> }) {
  const paid = orders.filter((o) => o.paymentStatus === 'paid');
  const revenue = paid.reduce((s, o) => s + o.totalPaise, 0);
  const toShip = orders.filter((o) => o.status === 'confirmed' || o.status === 'packed');
  const live = products.filter((p) => p.active).length;
  const checklist = [
    { done: flags.business, label: 'Business details for your policy pages', hint: 'Your legal name, support email and phone. Razorpay checks these pages before activating payments.', tab: 'homepage' },
    { done: flags.serviceRole, label: 'Supabase service-role key on the server', hint: 'Needed for checkout and automatic owner access.' },
    { done: flags.razorpay, label: 'Razorpay keys added', hint: 'Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET (start with Test Mode keys).' },
    { done: flags.webhook, label: 'Razorpay webhook secret', hint: 'Optional but recommended: confirms payments even if a customer closes the tab.' },
    { done: rules.some((r) => r.active), label: 'Delivery charges set', hint: 'Add at least an all-India delivery fee.', tab: 'delivery' },
    { done: live > 0, label: 'At least one product published', hint: 'Add a product, then publish it.', tab: 'products' },
  ];
  const stats = [
    { label: 'Revenue', value: moneyPaise(revenue), icon: IndianRupee, sub: `${paid.length} paid orders` },
    { label: 'To ship', value: String(toShip.length), icon: PackageCheck, sub: 'confirmed or packed', tab: 'orders' },
    { label: 'Live products', value: `${live}/${products.length}`, icon: Package, sub: `${products.filter((p) => p.kind === 'hamper').length} hampers`, tab: 'products' },
    { label: 'Customers', value: String(new Set(orders.map((o) => o.address.email)).size), icon: Star, sub: 'unique buyers' },
  ];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <button key={s.label} type="button" onClick={() => s.tab && go(s.tab)} className="card p-5 text-left transition hover:-translate-y-0.5 hover:shadow-soft">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-cream text-clay"><s.icon size={18} /></span>
            <p className="mt-4 text-[12px] uppercase tracking-[.14em] text-muted">{s.label}</p>
            <p className="mt-1 font-serif text-[34px] leading-none tabular-nums">{s.value}</p>
            <p className="mt-1 text-[12.5px] text-muted">{s.sub}</p>
          </button>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
        <section className="card p-6">
          <div className="flex items-center justify-between"><h2 className="font-serif text-[26px]">Latest orders</h2><button type="button" onClick={() => go('orders')} className="text-[13px] text-clay hover:underline">View all</button></div>
          <ul className="mt-4 divide-y divide-line">
            {orders.slice(0, 6).map((o) => (
              <li key={o.id} className="flex items-center gap-3 py-3 text-[14px]">
                <span className="flex-1"><span className="block font-medium">{o.address.recipient_name || o.orderNumber}</span><span className="text-[12.5px] text-muted">{o.orderNumber} · {new Date(o.createdAt).toLocaleDateString('en-IN')}</span></span>
                <span className={`rounded-full px-2.5 py-1 text-[11.5px] ${STATUS_TONE[o.status] ?? ''}`}>{o.status}</span>
                <span className="w-20 text-right tabular-nums">{moneyPaise(o.totalPaise)}</span>
              </li>
            ))}
            {orders.length === 0 && <li className="py-8 text-center text-[14px] text-muted">No orders yet — they will show up here the moment someone pays.</li>}
          </ul>
        </section>
        <section className="card p-6">
          <h2 className="font-serif text-[26px]">Store setup</h2>
          <ul className="mt-4 space-y-3">
            {checklist.map((c) => (
              <li key={c.label} className="flex gap-3">
                {c.done ? <CheckCircle2 size={19} className="mt-0.5 shrink-0 text-sage" /> : <XCircle size={19} className="mt-0.5 shrink-0 text-clay" />}
                <div className="text-[14px]">
                  <p className={c.done ? 'text-muted line-through decoration-taupe' : 'text-ink'}>{c.label}</p>
                  {!c.done && <p className="text-[12.5px] text-muted">{c.hint} {c.tab && <button type="button" onClick={() => go(c.tab!)} className="text-clay underline">Fix</button>}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

/* ---------------- Products ---------------- */
function ProductsTab({ products, categories, openEdit, openNew }: { products: AdminProduct[]; categories: string[]; openEdit?: string; openNew?: string }) {
  const router = useRouter();
  const [kind, setKind] = useState<'all' | ProductKind>('all');
  const [query, setQuery] = useState('');
  // Deep links from the shop: ?edit=<id> opens that product, ?new=hijab|accessory|hamper opens a blank one.
  const startNew = PRODUCT_KINDS.find((k) => k.value === openNew)?.value;
  const [editing, setEditing] = useState<AdminProduct | 'new' | null>(() => products.find((p) => p.id === openEdit || p.slug === openEdit) ?? (startNew ? 'new' : null));
  const [newKind, setNewKind] = useState<ProductKind>(startNew ?? 'hijab');
  const { error, run } = useError();
  const visible = products.filter((p) => (kind === 'all' || p.kind === kind) && (!query || `${p.name} ${p.category} ${p.color}`.toLowerCase().includes(query.toLowerCase())));

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[{ value: 'all' as const, plural: 'All' }, ...PRODUCT_KINDS].map((k) => (
            <button key={k.value} type="button" onClick={() => setKind(k.value)} className={`chip ${kind === k.value ? 'chip-active' : ''}`}>
              {k.plural} <span className="text-[11px] opacity-60">{k.value === 'all' ? products.length : products.filter((p) => p.kind === k.value).length}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products" className="h-11 rounded-full border border-line bg-white pl-9 pr-4 text-[13.5px] outline-none focus:border-clay" /></label>
          {PRODUCT_KINDS.map((k) => (
            <button key={k.value} type="button" onClick={() => { setNewKind(k.value); setEditing('new'); }} className={k.value === 'hijab' ? 'btn-primary btn-sm h-11' : 'btn-outline btn-sm h-11'}>
              {k.value === 'hamper' ? <Gift size={15} /> : <Plus size={15} />} {k.value === 'hijab' ? 'Add hijab' : k.value === 'accessory' ? 'Add accessory' : 'Build hamper'}
            </button>
          ))}
        </div>
      </div>
      {error && <p role="alert" className="mt-4 rounded-2xl border border-clay/30 bg-clay/5 p-3 text-[13.5px] text-clay">{error}</p>}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((p) => (
          <article key={p.id} className="group overflow-hidden rounded-[22px] border border-line bg-white transition hover:shadow-soft">
            <div className="relative aspect-[4/3] overflow-hidden bg-cream">
              <img src={p.image} alt="" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
              <div className="absolute left-3 top-3 flex gap-1.5">
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${p.active ? 'bg-sage text-white' : 'bg-white/90 text-muted'}`}>{p.active ? 'Live' : 'Draft'}</span>
                {p.kind !== 'hijab' && <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] text-cocoa">{p.kind === 'hamper' ? 'Hamper' : 'Accessory'}</span>}
                {!p.inStock && <span className="rounded-full bg-ink px-2.5 py-1 text-[11px] text-white">Sold out</span>}
              </div>
              {p.gallery.length > 0 && <span className="absolute bottom-3 right-3 rounded-full bg-white/90 px-2 py-0.5 text-[11px] text-cocoa">+{p.gallery.length} photos</span>}
            </div>
            <div className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-serif text-[21px] leading-tight">{p.name}</p>
                  <p className="mt-0.5 truncate text-[12.5px] text-muted">{p.category}{p.fabric ? ` · ${p.fabric}` : ''}</p>
                </div>
                <p className="shrink-0 font-medium tabular-nums">{money(p.price)}</p>
              </div>
              {p.kind === 'hamper' && <p className="mt-2 text-[12.5px] text-clay">{p.bundleProductIds.length} items inside</p>}
              <div className="mt-4 flex flex-wrap gap-1.5">
                <button type="button" onClick={() => setEditing(p)} className="btn-outline btn-sm"><Pencil size={13} /> Edit</button>
                <button type="button" onClick={() => run(async () => { await toggleProductPublished(p.id, !p.active); router.refresh(); })} className="btn-outline btn-sm">
                  {p.active ? <><EyeOff size={13} /> Unpublish</> : <><Eye size={13} /> Publish</>}
                </button>
                <button type="button" onClick={() => run(async () => { await setProductStock(p.id, !p.inStock); router.refresh(); })} className="btn-outline btn-sm">{p.inStock ? 'Mark sold out' : 'Back in stock'}</button>
                {p.active && <Link href={`/products/${p.slug}`} target="_blank" className="icon-btn h-[38px] w-[38px]" aria-label="View on store"><ArrowUpRight size={15} /></Link>}
                <button type="button" onClick={() => { if (confirm(`Delete “${p.name}”? This cannot be undone.`)) run(async () => { await deleteProduct(p.id); router.refresh(); }); }} className="icon-btn h-[38px] w-[38px] text-muted hover:text-clay" aria-label="Delete"><Trash2 size={15} /></button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {visible.length === 0 && (
        <div className="mt-6 flex flex-col items-center rounded-[24px] border border-dashed border-taupe/60 bg-white/50 py-16 text-center">
          <Package size={28} className="text-taupe" strokeWidth={1.3} />
          <p className="mt-3 font-serif text-[26px]">No products here yet</p>
          <button type="button" onClick={() => { setNewKind(kind === 'all' ? 'hijab' : kind); setEditing('new'); }} className="btn-primary mt-5"><Plus size={16} /> Add one</button>
        </div>
      )}

      {editing && (
        <ProductEditor
          product={editing === 'new' ? undefined : editing}
          initialKind={editing === 'new' ? newKind : editing.kind}
          allProducts={products}
          categories={categories}
          onClose={() => { setEditing(null); if (openEdit || openNew) router.replace('/admin?tab=products', { scroll: false }); }}
          onSaved={() => { setEditing(null); if (openEdit || openNew) router.replace('/admin?tab=products', { scroll: false }); router.refresh(); }}
        />
      )}
    </div>
  );
}

/* ---------------- Orders ---------------- */
function OrderRow({ order }: { order: AdminOrder }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(order.status);
  const [tracking, setTracking] = useState(order.trackingUrl);
  const [busy, setBusy] = useState(false);
  const { error, run } = useError();
  const a = order.address;
  return (
    <article className="overflow-hidden rounded-[20px] border border-line bg-white">
      <button type="button" onClick={() => setOpen((v) => !v)} className="grid w-full grid-cols-[1fr_auto] items-center gap-3 p-4 text-left sm:grid-cols-[1.2fr_1fr_auto_auto]">
        <span><span className="block font-medium">{a.recipient_name || '—'}</span><span className="text-[12.5px] text-muted">{order.orderNumber}{order.registered ? ' · account' : ' · guest'}</span></span>
        <span className="hidden text-[13px] text-muted sm:block">{new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>
        <span className={`rounded-full px-2.5 py-1 text-[11.5px] ${STATUS_TONE[order.status] ?? ''}`}>{order.paymentStatus === 'paid' ? order.status : `${order.status} · ${order.paymentStatus}`}</span>
        <span className="hidden w-24 text-right font-medium tabular-nums sm:block">{moneyPaise(order.totalPaise)}</span>
      </button>
      {open && (
        <div className="grid animate-fade-in gap-6 border-t border-line bg-ivory/60 p-5 md:grid-cols-2">
          <div className="text-[14px]">
            <p className="eyebrow">Ship to</p>
            <p className="mt-2 font-medium">{a.recipient_name}</p>
            <p className="text-muted">{[a.line1, a.line2].filter(Boolean).join(', ')}</p>
            <p className="text-muted">{a.city}, {a.state} {a.pincode}</p>
            <p className="mt-2"><a href={`tel:${a.phone}`} className="text-clay">{a.phone}</a> · <a href={`mailto:${a.email}`} className="text-clay">{a.email}</a></p>
            <ul className="mt-4 space-y-1.5 border-t border-line pt-3">
              {order.items.map((i, idx) => <li key={idx} className="flex justify-between"><span>{i.name} × {i.quantity}</span><span className="tabular-nums text-muted">{moneyPaise(i.unitPricePaise * i.quantity)}</span></li>)}
              <li className="flex justify-between text-muted"><span>Delivery</span><span>{order.shippingPaise ? moneyPaise(order.shippingPaise) : 'Free'}</span></li>
              <li className="flex justify-between font-medium"><span>Total</span><span>{moneyPaise(order.totalPaise)}</span></li>
            </ul>
          </div>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); setBusy(true); run(async () => { await updateOrder({ id: order.id, status, trackingUrl: tracking }); router.refresh(); }).finally(() => setBusy(false)); }}>
            <p className="eyebrow">Fulfilment</p>
            <div className="flex flex-wrap gap-1.5">
              {ORDER_STATUSES.map((s) => <button key={s} type="button" onClick={() => setStatus(s)} className={`rounded-full border px-3 py-1.5 text-[12.5px] capitalize transition ${status === s ? 'border-cocoa bg-cocoa text-white' : 'border-line bg-white hover:border-taupe'}`}>{s}</button>)}
            </div>
            <label className="label">Tracking link (optional)<input value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="https://…" className="field" /></label>
            <button disabled={busy} className="btn-primary btn-sm">{busy ? 'Saving…' : 'Save order'}</button>
            {error && <p className="text-[13px] text-clay">{error}</p>}
          </form>
        </div>
      )}
    </article>
  );
}

function OrdersTab({ orders }: { orders: AdminOrder[] }) {
  const [filter, setFilter] = useState('all');
  const visible = orders.filter((o) => filter === 'all' || (filter === 'to-ship' ? ['confirmed', 'packed'].includes(o.status) : o.status === filter));
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {['all', 'to-ship', 'pending', 'shipped', 'delivered', 'cancelled'].map((f) => (
          <button key={f} type="button" onClick={() => setFilter(f)} className={`chip capitalize ${filter === f ? 'chip-active' : ''}`}>{f.replace('-', ' ')}</button>
        ))}
      </div>
      <div className="mt-5 space-y-3">
        {visible.map((o) => <OrderRow key={o.id} order={o} />)}
        {visible.length === 0 && <p className="rounded-2xl bg-white p-10 text-center text-[14px] text-muted">No orders in this view.</p>}
      </div>
    </div>
  );
}

/* ---------------- Delivery ---------------- */
function DeliveryTab({ rules }: { rules: ShippingRule[] }) {
  const router = useRouter();
  const { error, run } = useError();
  const [busy, setBusy] = useState(false);
  const nationwide = rules.find((r) => !r.pincode && !r.state && !r.city);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const f = new FormData(form);
    setBusy(true);
    run(async () => {
      await addShippingRule({ pincode: String(f.get('pincode') ?? ''), state: String(f.get('state') ?? ''), city: String(f.get('city') ?? ''), fee: String(f.get('fee') ?? '0') });
      form.reset();
      router.refresh();
    }).finally(() => setBusy(false));
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[.9fr_1.1fr]">
      <section className="card p-6">
        <h2 className="font-serif text-[26px]">Add a delivery charge</h2>
        <p className="mt-1 text-[13.5px] leading-6 text-muted">Leave PIN, city and state empty for an <strong>all-India</strong> rate. Add more specific rules (a state, city or single PIN) to override it. The most specific match wins at checkout.</p>
        <form onSubmit={submit} className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="label">State <span className="text-muted">(optional)</span><input name="state" placeholder="e.g. Karnataka" className="field" /></label>
          <label className="label">City <span className="text-muted">(optional)</span><input name="city" placeholder="e.g. Bengaluru" className="field" /></label>
          <label className="label">PIN code <span className="text-muted">(optional)</span><input name="pincode" inputMode="numeric" maxLength={6} placeholder="560001" className="field" /></label>
          <label className="label">Delivery fee (₹)<input name="fee" type="number" min="0" step="1" required placeholder="0 for free" className="field" /></label>
          <button disabled={busy} className="btn-primary sm:col-span-2">{busy ? 'Saving…' : 'Save delivery rule'}</button>
          {error && <p className="text-[13px] text-clay sm:col-span-2">{error}</p>}
        </form>
      </section>
      <section className="card p-6">
        <h2 className="font-serif text-[26px]">Active rules</h2>
        {!nationwide && <p className="mt-3 flex gap-2 rounded-2xl bg-amber-50 p-3 text-[13px] text-amber-900"><AlertTriangle size={16} className="shrink-0" /> No all-India rate yet — customers outside your specific rules cannot check out.</p>}
        <ul className="mt-4 divide-y divide-line">
          {rules.map((r) => (
            <li key={r.id} className="flex items-center gap-3 py-3 text-[14px]">
              <MapPin size={16} className="text-clay" />
              <span className="flex-1">{[r.pincode, r.city, r.state].filter(Boolean).join(' · ') || 'All of India'}</span>
              <span className="font-medium tabular-nums">{r.feePaise ? moneyPaise(r.feePaise) : 'Free'}</span>
              <button type="button" onClick={() => run(async () => { await deleteShippingRule(r.id); router.refresh(); })} className="icon-btn h-9 w-9 text-muted hover:text-clay" aria-label="Delete rule"><Trash2 size={15} /></button>
            </li>
          ))}
          {rules.length === 0 && <li className="py-8 text-center text-[14px] text-muted">No delivery rules yet.</li>}
        </ul>
      </section>
    </div>
  );
}

/* ---------------- Database update ---------------- */
function DatabaseUpdateBanner({ sql, editorUrl }: { sql: string; editorUrl: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(sql); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { setCopied(false); }
  }
  return (
    <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-[13.5px] leading-6 text-amber-900 sm:p-5">
      <p className="flex gap-2 font-medium"><AlertTriangle size={18} className="mt-0.5 shrink-0" /> One-time database update needed</p>
      <p className="mt-1 pl-[26px]">Until this is done, hampers, extra photos, stock, customer profiles and birthdays won&apos;t save.</p>
      <ol className="mt-3 list-decimal space-y-1 pl-[44px]">
        <li>Press <strong>Copy update</strong>.</li>
        <li>Press <strong>Open Supabase SQL editor</strong>, paste, and press <strong>Run</strong>. It&apos;s safe to run more than once.</li>
        <li>Come back and refresh this page — this box disappears.</li>
      </ol>
      <div className="mt-4 flex flex-wrap gap-2 pl-[26px]">
        {sql ? (
          <button type="button" onClick={copy} className="btn-primary btn-sm">{copied ? <><Check size={14} /> Copied</> : 'Copy update'}</button>
        ) : (
          <span className="text-[12.5px]">Copy the two newest files from <code>supabase/migrations</code> on GitHub.</span>
        )}
        <a href={editorUrl} target="_blank" rel="noreferrer" className="btn-outline btn-sm bg-white">Open Supabase SQL editor</a>
      </div>
    </div>
  );
}

/* ---------------- Shell ---------------- */
export default function AdminDashboard(props: {
  migrationSql: string; sqlEditorUrl: string; tab: string; openEdit?: string; openNew?: string; viewer: Viewer; products: AdminProduct[]; orders: AdminOrder[]; reviews: AdminReview[]; rules: ShippingRule[];
  content: StorefrontContent; categories: string[]; schemaOutdated: boolean; assistantConfigured: boolean;
  razorpayConfigured: boolean; webhookConfigured: boolean; serviceRoleConfigured: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [tab, setTab] = useState(TABS.some((t) => t.id === props.tab) ? props.tab : 'overview');
  const go = (next: string) => { setTab(next); router.replace(`${pathname}?tab=${next}`, { scroll: false }); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const toShip = useMemo(() => props.orders.filter((o) => ['confirmed', 'packed'].includes(o.status)).length, [props.orders]);
  const pendingReviews = props.reviews.filter((r) => !r.published).length;
  const current = TABS.find((t) => t.id === tab)!;

  return (
    <div className="min-h-screen bg-[#F6F1EB]">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-line bg-ivory p-5 lg:flex">
        <Link href="/" className="px-2">
          <span className="block font-serif text-[26px] font-medium tracking-[.2em]">ZAIRA</span>
          <span className="text-[9px] uppercase tracking-[.4em] text-muted">Owner studio</span>
        </Link>
        <nav className="mt-8 flex flex-col gap-1">
          {TABS.map((t) => (
            <button key={t.id} type="button" onClick={() => go(t.id)} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] transition ${tab === t.id ? 'bg-cocoa text-ivory shadow-soft' : 'text-cocoa-soft hover:bg-cream'}`}>
              <t.icon size={17} /> <span className="flex-1">{t.label}</span>
              {t.id === 'orders' && toShip > 0 && <span className="rounded-full bg-clay px-1.5 text-[11px] text-white">{toShip}</span>}
              {t.id === 'reviews' && pendingReviews > 0 && <span className="rounded-full bg-clay px-1.5 text-[11px] text-white">{pendingReviews}</span>}
            </button>
          ))}
        </nav>
        <div className="mt-auto space-y-2">
          <Link href="/" target="_blank" className="flex items-center gap-2 rounded-xl px-3 py-2 text-[13.5px] text-cocoa-soft hover:bg-cream"><ArrowUpRight size={15} /> View store</Link>
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3">
            <Avatar name={props.viewer.name} src={props.viewer.avatarUrl} size={34} />
            <div className="min-w-0 flex-1"><p className="truncate text-[13.5px] font-medium">{props.viewer.name}</p><p className="truncate text-[11.5px] text-muted">{props.viewer.email}</p></div>
            <form action={signOutAdmin}><button className="text-muted hover:text-clay" aria-label="Sign out"><LogOut size={16} /></button></form>
          </div>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-line bg-[#F6F1EB]/90 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-8">
            <div>
              <p className="text-[12px] text-muted">Salaam, {props.viewer.name.split(' ')[0]}</p>
              <h1 className="font-serif text-[32px] leading-none">{current.label}</h1>
            </div>
            <div className="flex items-center gap-2 lg:hidden">
              <Link href="/" className="btn-outline btn-sm">Store</Link>
              <form action={signOutAdmin}><button className="icon-btn" aria-label="Sign out"><LogOut size={17} /></button></form>
            </div>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-5 pb-3 [scrollbar-width:none] lg:hidden">
            {TABS.map((t) => (
              <button key={t.id} type="button" onClick={() => go(t.id)} className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] ${tab === t.id ? 'bg-cocoa text-ivory' : 'bg-white text-cocoa-soft'}`}><t.icon size={14} /> {t.label}</button>
            ))}
          </nav>
        </header>

        <main className="px-5 py-6 sm:px-8 sm:py-8">
          {props.schemaOutdated && <DatabaseUpdateBanner sql={props.migrationSql} editorUrl={props.sqlEditorUrl} />}
          <div key={tab} className="animate-fade-in">
            {tab === 'overview' && <Overview products={props.products} orders={props.orders} rules={props.rules} go={go} flags={{ business: Boolean(props.content.legalName && props.content.contactEmail && props.content.contactPhone), razorpay: props.razorpayConfigured, webhook: props.webhookConfigured, serviceRole: props.serviceRoleConfigured }} />}
            {tab === 'products' && <ProductsTab products={props.products} categories={props.categories} openEdit={props.openEdit} openNew={props.openNew} />}
            {tab === 'orders' && <OrdersTab orders={props.orders} />}
            {tab === 'delivery' && <DeliveryTab rules={props.rules} />}
            {tab === 'reviews' && (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {props.reviews.map((r) => <CustomerReviewCard key={r.id} {...r} />)}
                {props.reviews.length === 0 && <p className="col-span-full rounded-2xl bg-white p-10 text-center text-[14px] text-muted">No customer photos yet. Approved photos appear on product pages and the homepage.</p>}
              </div>
            )}
            {tab === 'homepage' && <div className="card p-2 sm:p-4"><StorefrontEditor initialContent={props.content} /></div>}
            {tab === 'assistant' && <ProductAssistant configured={props.assistantConfigured} />}
          </div>
        </main>
      </div>
    </div>
  );
}
