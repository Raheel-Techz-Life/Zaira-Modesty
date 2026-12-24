'use client';
/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import {
  Check, AlertTriangle, ChevronDown, Menu, PencilLine, Sparkles, ArrowUpRight, Eye, EyeOff, Gift, Home, LogOut,
  MapPin, Package, PackageCheck, Pencil, Plus, Search, ShoppingBag, Star, Trash2, Truck, XCircle,
} from 'lucide-react';
import Avatar from '@/components/avatar';
import ProductEditor from './product-form';
import ProductAssistant from './product-assistant';
import OrdersBoard, { ORDER_STAGES, stageCount, type AdminOrder, type StageId } from './orders-board';
import StorefrontEditor from './storefront-editor';
import CustomerReviewCard from './customer-review-card';
import { deleteProduct, setProductStock, signOutAdmin, toggleProductPublished } from './actions/products';
import { addShippingRule, deleteShippingRule } from './actions/delivery';
import { PRODUCT_KINDS, moneyPaise, money, type Product, type ProductKind } from '@/lib/products';
import type { Viewer } from '@/lib/auth';
import type { StorefrontContent } from '@/lib/storefront-content';
import { unwrap } from '@/lib/action-result';

export type AdminProduct = Product & { active: boolean; featured: boolean };
export type { AdminOrder } from './orders-board';
export type AdminReview = { id: string; productName: string; rating: number; published: boolean; createdAt: string; imageUrl: string };
export type ShippingRule = { id: string; pincode: string; state: string; city: string; feePaise: number; active: boolean };

const TABS = [
  { id: 'overview', label: 'Home', icon: Home },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'assistant', label: 'Add with AI', icon: Sparkles },
  { id: 'delivery', label: 'Delivery fees', icon: Truck },
  { id: 'reviews', label: 'Customer photos', icon: Star },
  { id: 'homepage', label: 'Homepage & policies', icon: PencilLine },
] as const;
const PRIMARY = ['overview', 'orders', 'products', 'assistant'];

function useError() {
  const [error, setError] = useState('');
  return { error, setError, run: async (fn: () => Promise<unknown>) => { setError(''); try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); } } };
}

/* ---------------- Overview ---------------- */
function HomeTab({ orders, products, go, goOrders, flags, aiReady }: {
  orders: AdminOrder[]; products: AdminProduct[]; go: (tab: string) => void; goOrders: (stage: StageId) => void;
  flags: Record<string, boolean>; aiReady: boolean;
}) {
  const toPack = stageCount(orders, 'pack');
  const toSend = stageCount(orders, 'send');
  const onWay = stageCount(orders, 'way');
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime();
  const paidThisMonth = orders.filter((o) => o.paymentStatus === 'paid' && new Date(o.createdAt).getTime() >= monthStart);
  const live = products.filter((p) => p.active).length;
  const setup = [
    { done: flags.business, label: 'Add your name, email & phone for the policy pages', tab: 'homepage' },
    { done: flags.serviceRole, label: 'Server key for checkout (SUPABASE_SERVICE_ROLE_KEY)' },
    { done: flags.razorpay, label: 'Connect Razorpay so customers can pay' },
    { done: flags.delivery, label: 'Set a delivery fee', tab: 'delivery' },
    { done: live > 0, label: 'Put at least one product live', tab: 'products' },
  ].filter((x) => !x.done);

  const tiles = [
    { stage: 'pack' as const, n: toPack, label: toPack === 1 ? 'order to pack' : 'orders to pack', icon: PackageCheck, hot: toPack > 0 },
    { stage: 'send' as const, n: toSend, label: 'ready to send', icon: Truck, hot: false },
    { stage: 'way' as const, n: onWay, label: 'on the way', icon: ShoppingBag, hot: false },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        {tiles.map((t) => (
          <button key={t.stage} type="button" onClick={() => goOrders(t.stage)}
            className={`flex flex-col items-start rounded-[22px] p-4 text-left transition active:scale-[.98] ${t.hot ? 'bg-clay text-white shadow-lift' : 'bg-white text-ink shadow-soft'}`}>
            <t.icon size={20} className={t.hot ? 'text-white' : 'text-clay'} />
            <span className="mt-3 text-[38px] font-light leading-none tabular-nums">{t.n}</span>
            <span className={`mt-1 text-[12.5px] leading-4 ${t.hot ? 'text-white/85' : 'text-muted'}`}>{t.label}</span>
          </button>
        ))}
      </div>
      {toPack === 0 && toSend === 0 && <p className="px-1 text-[14px] text-muted">All caught up. New paid orders will appear under “to pack”.</p>}

      <div className="grid gap-3 sm:grid-cols-2">
        <button type="button" onClick={() => go(aiReady ? 'assistant' : 'products')} className="flex items-center gap-4 rounded-[22px] bg-cocoa p-5 text-left text-ivory shadow-soft active:scale-[.99]">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/10"><Sparkles size={22} /></span>
          <span><span className="block text-[16px]">{aiReady ? 'Add a product with AI' : 'Add a product'}</span><span className="block text-[13px] text-ivory/70">{aiReady ? 'Send photos and the price — done.' : 'Photos, price and fabric.'}</span></span>
        </button>
        <button type="button" onClick={() => go('products')} className="flex items-center gap-4 rounded-[22px] bg-white p-5 text-left shadow-soft active:scale-[.99]">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-cream text-clay"><Package size={22} /></span>
          <span><span className="block text-[16px]">Your products</span><span className="block text-[13px] text-muted">{live} live · {products.length - live} hidden</span></span>
        </button>
      </div>

      <div className="flex items-center justify-between rounded-[22px] bg-white px-5 py-4 shadow-soft">
        <span className="text-[13.5px] text-muted">This month</span>
        <span className="text-right"><span className="block text-[24px] font-light leading-none tabular-nums">{moneyPaise(paidThisMonth.reduce((s, o) => s + o.totalPaise, 0))}</span><span className="text-[12.5px] text-muted">{paidThisMonth.length} paid {paidThisMonth.length === 1 ? 'order' : 'orders'}</span></span>
      </div>

      {setup.length > 0 && (
        <details className="group rounded-[22px] bg-white p-5 shadow-soft" open={setup.length >= 3}>
          <summary className="flex cursor-pointer list-none items-center justify-between text-[15px]">
            <span className="flex items-center gap-2"><AlertTriangle size={17} className="text-clay" /> Finish setting up · {setup.length} left</span>
            <ChevronDown size={16} className="text-muted transition group-open:rotate-180" />
          </summary>
          <ul className="mt-4 space-y-3">
            {setup.map((x) => (
              <li key={x.label} className="flex items-start gap-3 text-[14px]">
                <XCircle size={18} className="mt-0.5 shrink-0 text-clay" />
                <span className="flex-1">{x.label}</span>
                {x.tab && <button type="button" onClick={() => go(x.tab!)} className="shrink-0 text-[13px] text-clay underline">Do it</button>}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[12.5px] text-muted">Items without a button are set in Vercel by whoever manages the website.</p>
        </details>
      )}
    </div>
  );
}

/* ---------------- Products ---------------- */
function ProductsTab({ products, categories, openEdit, openNew }: { products: AdminProduct[]; categories: string[]; openEdit?: string; openNew?: string }) {
  const router = useRouter();
  const [kind, setKind] = useState<'all' | ProductKind>('all');
  const [query, setQuery] = useState('');
  // Deep links from the shop: ?edit=<id> opens that product, ?new=abaya|hijab|accessory|hamper opens a blank one.
  const startNew = PRODUCT_KINDS.find((k) => k.value === openNew)?.value;
  const [editing, setEditing] = useState<AdminProduct | 'new' | null>(() => products.find((p) => p.id === openEdit || p.slug === openEdit) ?? (startNew ? 'new' : null));
  const [newKind, setNewKind] = useState<ProductKind>(startNew ?? 'abaya');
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
            <button key={k.value} type="button" onClick={() => { setNewKind(k.value); setEditing('new'); }} className={k.value === 'abaya' ? 'btn-primary btn-sm h-11' : 'btn-outline btn-sm h-11'}>
              {k.value === 'hamper' ? <Gift size={15} /> : <Plus size={15} />} {k.value === 'hamper' ? 'Build hamper' : `Add ${k.label.toLowerCase()}`}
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
                {p.kind !== 'abaya' && <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] text-cocoa">{p.kind === 'hamper' ? 'Hamper' : p.kind === 'hijab' ? 'Hijab' : 'Accessory'}</span>}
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
                <button type="button" onClick={() => run(async () => { unwrap(await toggleProductPublished(p.id, !p.active)); router.refresh(); })} className="btn-outline btn-sm">
                  {p.active ? <><EyeOff size={13} /> Unpublish</> : <><Eye size={13} /> Publish</>}
                </button>
                <button type="button" onClick={() => run(async () => { unwrap(await setProductStock(p.id, !p.inStock)); router.refresh(); })} className="btn-outline btn-sm">{p.inStock ? 'Mark sold out' : 'Back in stock'}</button>
                {p.active && <Link href={`/products/${p.slug}`} target="_blank" className="icon-btn h-[38px] w-[38px]" aria-label="View on store"><ArrowUpRight size={15} /></Link>}
                <button type="button" onClick={() => { if (confirm(`Delete “${p.name}”? This cannot be undone.`)) run(async () => { unwrap(await deleteProduct(p.id)); router.refresh(); }); }} className="icon-btn h-[38px] w-[38px] text-muted hover:text-clay" aria-label="Delete"><Trash2 size={15} /></button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {visible.length === 0 && (
        <div className="mt-6 flex flex-col items-center rounded-[24px] border border-dashed border-taupe/60 bg-white/50 py-16 text-center">
          <Package size={28} className="text-taupe" strokeWidth={1.3} />
          <p className="mt-3 font-serif text-[26px]">No products here yet</p>
          <button type="button" onClick={() => { setNewKind(kind === 'all' ? 'abaya' : kind); setEditing('new'); }} className="btn-primary mt-5"><Plus size={16} /> Add one</button>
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
      unwrap(await addShippingRule({ pincode: String(f.get('pincode') ?? ''), state: String(f.get('state') ?? ''), city: String(f.get('city') ?? ''), fee: String(f.get('fee') ?? '0') }));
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
              <button type="button" onClick={() => run(async () => { unwrap(await deleteShippingRule(r.id)); router.refresh(); })} className="icon-btn h-9 w-9 text-muted hover:text-clay" aria-label="Delete rule"><Trash2 size={15} /></button>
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
  demo?: boolean; migrationSql: string; sqlEditorUrl: string; tab: string; stage?: string; openEdit?: string; openNew?: string; viewer: Viewer; products: AdminProduct[]; orders: AdminOrder[]; reviews: AdminReview[]; rules: ShippingRule[];
  content: StorefrontContent; categories: string[]; schemaOutdated: boolean; assistantConfigured: boolean;
  razorpayConfigured: boolean; webhookConfigured: boolean; serviceRoleConfigured: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [tab, setTab] = useState<string>(TABS.some((t) => t.id === props.tab) ? props.tab : 'overview');
  const [stage, setStage] = useState<StageId>(ORDER_STAGES.some((s) => s.id === props.stage) ? props.stage as StageId : 'pack');
  const [moreOpen, setMoreOpen] = useState(false);
  const go = (next: string) => {
    setTab(next);
    setMoreOpen(false);
    router.replace(`${pathname}?tab=${next}`, { scroll: false });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const goOrders = (next: StageId) => { setStage(next); setTab('orders'); router.replace(`${pathname}?tab=orders&stage=${next}`, { scroll: false }); window.scrollTo({ top: 0 }); };
  const toPack = stageCount(props.orders, 'pack');
  const pendingReviews = props.reviews.filter((r) => !r.published).length;
  const current = TABS.find((t) => t.id === tab)!;
  const badge = (id: string) => (id === 'orders' ? toPack : id === 'reviews' ? pendingReviews : 0);
  const flags = {
    business: Boolean(props.content.legalName && props.content.contactEmail && props.content.contactPhone),
    razorpay: props.razorpayConfigured, serviceRole: props.serviceRoleConfigured, delivery: props.rules.some((r) => r.active),
  };

  return (
    <div className="min-h-screen bg-[#F3EFE8] pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-line bg-ivory p-5 lg:flex">
        <Link href="/" className="px-2">
          <span className="block font-serif text-[26px] font-medium tracking-[.2em]">ZAIRA</span>
          <span className="text-[9px] uppercase tracking-[.4em] text-muted">Owner studio</span>
        </Link>
        <nav className="mt-8 flex flex-col gap-1">
          {TABS.map((t) => (
            <button key={t.id} type="button" onClick={() => go(t.id)} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] transition ${tab === t.id ? 'bg-cocoa text-ivory shadow-soft' : 'text-cocoa-soft hover:bg-cream'}`}>
              <t.icon size={17} /> <span className="flex-1">{t.label}</span>
              {badge(t.id) > 0 && <span className="rounded-full bg-clay px-1.5 text-[11px] text-white">{badge(t.id)}</span>}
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
        <header className="sticky top-0 z-30 border-b border-line bg-[#F3EFE8]/90 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-8 sm:py-4">
            <div className="min-w-0">
              {tab === 'overview' && <p className="text-[13px] text-muted">Salaam, {props.viewer.name.split(' ')[0]}</p>}
              <h1 className="truncate font-serif text-[28px] leading-tight sm:text-[32px]">{tab === 'overview' ? 'Today' : current.label}</h1>
            </div>
            <Link href="/" className="btn-outline btn-sm shrink-0 lg:hidden"><ArrowUpRight size={14} /> Shop</Link>
          </div>
        </header>

        <main className="px-4 py-5 sm:px-8 sm:py-8">
          {props.demo && (
            <p className="mb-5 rounded-2xl bg-cocoa px-4 py-3 text-[13.5px] leading-6 text-ivory">
              <strong>Demo preview.</strong> These are sample orders and nothing you press is saved. To run the real shop, sign in with the owner’s Google account.
            </p>
          )}
          {props.schemaOutdated && <DatabaseUpdateBanner sql={props.migrationSql} editorUrl={props.sqlEditorUrl} />}
          <div key={tab} className="animate-fade-in">
            {tab === 'overview' && <HomeTab orders={props.orders} products={props.products} go={go} goOrders={goOrders} flags={flags} aiReady={props.assistantConfigured} />}
            {tab === 'orders' && <OrdersBoard orders={props.orders} stage={stage} onStage={goOrders} />}
            {tab === 'products' && <ProductsTab products={props.products} categories={props.categories} openEdit={props.openEdit} openNew={props.openNew} />}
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

      {/* Phone: bottom bar with the four things she actually does, everything else under More */}
      {moreOpen && <button type="button" aria-label="Close menu" onClick={() => setMoreOpen(false)} className="fixed inset-0 z-40 bg-ink/30 lg:hidden" />}
      {moreOpen && (
        <div className="pb-safe fixed inset-x-0 bottom-0 z-50 animate-slide-in rounded-t-[28px] bg-ivory p-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] shadow-lift lg:hidden">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" />
          {TABS.filter((t) => !PRIMARY.includes(t.id)).map((t) => (
            <button key={t.id} type="button" onClick={() => go(t.id)} className="flex w-full items-center gap-4 rounded-2xl px-3 py-3.5 text-left text-[16px] active:bg-cream">
              <t.icon size={20} className="text-clay" /> <span className="flex-1">{t.label}</span>
              {badge(t.id) > 0 && <span className="rounded-full bg-clay px-2 text-[12px] text-white">{badge(t.id)}</span>}
            </button>
          ))}
          <Link href="/" className="flex items-center gap-4 rounded-2xl px-3 py-3.5 text-[16px] active:bg-cream"><ArrowUpRight size={20} className="text-clay" /> View the shop</Link>
          <form action={signOutAdmin}><button className="flex w-full items-center gap-4 rounded-2xl px-3 py-3.5 text-left text-[16px] text-muted active:bg-cream"><LogOut size={20} /> Sign out</button></form>
        </div>
      )}
      <nav aria-label="Dashboard" className="pb-safe fixed inset-x-0 bottom-0 z-50 border-t border-line bg-ivory/95 backdrop-blur-xl lg:hidden">
        <div className="flex h-16">
          {TABS.filter((t) => PRIMARY.includes(t.id)).map((t) => (
            <button key={t.id} type="button" onClick={() => go(t.id)} className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] ${tab === t.id && !moreOpen ? 'text-clay' : 'text-cocoa-soft'}`}>
              <span className="relative"><t.icon size={22} strokeWidth={1.7} />
                {badge(t.id) > 0 && <span className="absolute -right-2.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-clay px-1 text-[10.5px] text-white">{badge(t.id)}</span>}
              </span>
              {t.id === 'assistant' ? 'Add' : t.label}
            </button>
          ))}
          <button type="button" onClick={() => setMoreOpen((v) => !v)} className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] ${moreOpen || !PRIMARY.includes(tab) ? 'text-clay' : 'text-cocoa-soft'}`}>
            <span className="relative"><Menu size={22} strokeWidth={1.7} />{pendingReviews > 0 && <span className="absolute -right-1 -top-0.5 h-2.5 w-2.5 rounded-full bg-clay" />}</span>
            More
          </button>
        </div>
      </nav>
    </div>
  );
}
