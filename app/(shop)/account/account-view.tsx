'use client';
/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { CakeSlice, Check, ChevronDown, LayoutDashboard, Mail, MapPin, Package, PencilLine, Phone, Plus, Star, Trash2, Truck, UserRound } from 'lucide-react';
import Avatar from '@/components/avatar';
import AddressForm from '@/components/address-form';
import SignOutButton from '@/components/sign-out-button';
import { deleteAddress, setDefaultAddress, updateProfile } from './actions';
import type { Viewer } from '@/lib/auth';
import type { CustomerOrder, SavedAddress } from '@/lib/account';
import { moneyPaise } from '@/lib/products';
import { unwrap } from '@/lib/action-result';

const STEPS = ['confirmed', 'packed', 'shipped', 'delivered'] as const;
const STATUS_LABEL: Record<string, string> = {
  pending: 'Awaiting payment', confirmed: 'Confirmed', packed: 'Packed', shipped: 'Shipped',
  delivered: 'Delivered', cancelled: 'Cancelled', refunded: 'Refunded',
};

function StatusPill({ status }: { status: string }) {
  const tone = status === 'delivered' ? 'bg-sage/15 text-sage'
    : status === 'cancelled' || status === 'refunded' ? 'bg-muted/10 text-muted'
      : status === 'pending' ? 'bg-amber-100 text-amber-800' : 'bg-clay/10 text-clay';
  return <span className={`rounded-full px-3 py-1 text-[12px] font-medium ${tone}`}>{STATUS_LABEL[status] ?? status}</span>;
}

function OrderCard({ order }: { order: CustomerOrder }) {
  const [open, setOpen] = useState(false);
  const stepIndex = STEPS.indexOf(order.status as typeof STEPS[number]);
  return (
    <article className="overflow-hidden rounded-[22px] border border-line bg-white transition hover:shadow-soft">
      <button type="button" onClick={() => setOpen((v) => !v)} className="flex w-full flex-wrap items-center gap-3 p-4 text-left sm:gap-4 sm:p-5">
        <div className="flex -space-x-3">
          {order.items.slice(0, 3).map((item, i) => (
            item.image
              ? <img key={i} src={item.image} alt="" className="h-14 w-12 rounded-lg border-2 border-white object-cover" />
              : <span key={i} className="flex h-14 w-12 items-center justify-center rounded-lg border-2 border-white bg-cream"><Package size={16} className="text-taupe" /></span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-medium text-ink">{order.orderNumber}</p>
          <p className="text-[13px] text-muted">{new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} · {order.items.reduce((s, i) => s + i.quantity, 0)} items</p>
        </div>
        <StatusPill status={order.status} />
        <p className="w-24 text-right font-serif text-[22px] tabular-nums">{moneyPaise(order.totalPaise)}</p>
        <ChevronDown size={18} className={`text-muted transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="animate-fade-in border-t border-line bg-ivory/60 p-5">
          {stepIndex >= 0 && (
            <ol className="mb-6 grid grid-cols-4 gap-2">
              {STEPS.map((step, i) => (
                <li key={step} className="text-center">
                  <div className={`h-1.5 rounded-full ${i <= stepIndex ? 'bg-clay' : 'bg-sand'}`} />
                  <p className={`mt-2 text-[11.5px] uppercase tracking-[.1em] ${i <= stepIndex ? 'text-clay' : 'text-muted'}`}>{STATUS_LABEL[step]}</p>
                </li>
              ))}
            </ol>
          )}
          <ul className="space-y-3">
            {order.items.map((item, i) => (
              <li key={i} className="flex items-center justify-between gap-3 text-[14px]">
                <span>{item.slug ? <Link href={`/products/${item.slug}`} className="hover:text-clay">{item.name}</Link> : item.name}{item.size && <span className="text-muted"> · Size {item.size}</span>}</span>
                <span className="tabular-nums text-muted">{item.quantity} × {moneyPaise(item.unitPricePaise)}</span>
              </li>
            ))}
            <li className="flex justify-between border-t border-line pt-3 text-[13px] text-muted"><span>Delivery</span><span>{order.shippingPaise ? moneyPaise(order.shippingPaise) : 'Free'}</span></li>
          </ul>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-[13px] text-muted">
            <p className="flex items-center gap-2"><MapPin size={14} /> {[order.address.line1, order.address.city, order.address.pincode].filter(Boolean).join(', ')}</p>
            {order.trackingUrl && <a href={order.trackingUrl} target="_blank" rel="noreferrer" className="btn-outline btn-sm"><Truck size={14} /> Track parcel</a>}
          </div>
        </div>
      )}
    </article>
  );
}

export default function AccountView({ viewer, addresses, orders }: { viewer: Viewer; addresses: SavedAddress[]; orders: CustomerOrder[] }) {
  const router = useRouter();
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [addressMode, setAddressMode] = useState<'none' | 'new' | string>('none');

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    setProfileBusy(true);
    setProfileMsg(null);
    try {
      unwrap(await updateProfile({ fullName: String(f.get('fullName') ?? ''), phone: String(f.get('phone') ?? ''), birthday: String(f.get('birthday') ?? ''), gender: String(f.get('gender') ?? '') }));
      setProfileMsg({ ok: true, text: 'Profile saved.' });
      setEditingProfile(false);
      router.refresh();
    } catch (error) {
      setProfileMsg({ ok: false, text: error instanceof Error ? error.message : 'Could not save.' });
    } finally {
      setProfileBusy(false);
    }
  }

  const totalSpent = orders.filter((o) => o.paymentStatus === 'paid').reduce((s, o) => s + o.totalPaise, 0);
  const firstName = viewer.name.split(' ')[0];

  return (
    <main className="container-x py-5 sm:py-10">
      {/* Hero card */}
      <section className="relative overflow-hidden rounded-[28px] bg-cocoa p-6 text-ivory sm:rounded-[32px] sm:p-10">
        <div aria-hidden="true" className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-clay/30 blur-2xl" />
        <div className="relative flex flex-wrap items-center gap-4 sm:gap-6">
          <Avatar name={viewer.name} src={viewer.avatarUrl} size={72} className="ring-4 ring-white/20" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] uppercase tracking-[.22em] text-taupe">My account</p>
            <h1 className="mt-1 font-serif text-[32px] leading-tight sm:text-[48px]">Salaam, {firstName}</h1>
            <p className="mt-1 text-[14px] text-ivory/65">{viewer.email}</p>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            {viewer.isAdmin && <Link href="/admin" className="btn-light"><LayoutDashboard size={16} /> Owner dashboard</Link>}
            <SignOutButton className="btn border border-white/25 text-ivory hover:bg-white/10" />
          </div>
        </div>
        <dl className="relative mt-8 grid grid-cols-3 gap-4 border-t border-white/10 pt-6">
          <div><dt className="text-[11px] uppercase tracking-[.16em] text-ivory/50">Orders</dt><dd className="mt-1 font-serif text-[30px]">{orders.length}</dd></div>
          <div><dt className="text-[11px] uppercase tracking-[.16em] text-ivory/50">Spent</dt><dd className="mt-1 truncate font-serif text-[24px] sm:text-[30px]">{moneyPaise(totalSpent)}</dd></div>
          <div><dt className="text-[11px] uppercase tracking-[.16em] text-ivory/50">Addresses</dt><dd className="mt-1 font-serif text-[30px]">{addresses.length}</dd></div>
        </dl>
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[.9fr_1.1fr]">
        <div className="space-y-8">
          {/* Profile */}
          <section className="card p-5 sm:p-8">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-serif text-[26px] sm:text-[28px]"><UserRound size={20} className="text-clay" /> Profile</h2>
              {!editingProfile && <button type="button" onClick={() => { setEditingProfile(true); setProfileMsg(null); }} className="btn-outline btn-sm"><PencilLine size={14} /> Edit</button>}
            </div>
            {editingProfile ? (
              <form onSubmit={saveProfile} className="mt-6 grid animate-fade-in gap-4">
                <label className="label">Full name<input name="fullName" required defaultValue={viewer.name} className="field" /></label>
                <label className="label">Phone number<input name="phone" type="tel" inputMode="tel" pattern="[+]?[0-9]{10,15}" defaultValue={viewer.phone} placeholder="10-digit mobile" className="field" /></label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="label">Birthday<input name="birthday" type="date" defaultValue={viewer.birthday} max={new Date().toISOString().slice(0, 10)} className="field" /></label>
                  <label className="label">Gender<select name="gender" defaultValue={viewer.gender} className="field"><option value="">Prefer not to say</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option></select></label>
                </div>
                <label className="label">Email<input value={viewer.email} disabled className="field bg-cream/50 text-muted" /><span className="mt-1 block text-[12px] text-muted">Linked to your Google account.</span></label>
                <div className="flex gap-2">
                  <button disabled={profileBusy} className="btn-primary">{profileBusy ? 'Saving…' : 'Save profile'}</button>
                  <button type="button" onClick={() => setEditingProfile(false)} className="btn-outline">Cancel</button>
                </div>
              </form>
            ) : (
              <dl className="mt-6 space-y-4 text-[15px]">
                <div className="flex items-center gap-3"><UserRound size={17} className="text-muted" /><dd>{viewer.name}</dd></div>
                <div className="flex items-center gap-3"><Mail size={17} className="text-muted" /><dd className="truncate">{viewer.email}</dd></div>
                <div className="flex items-center gap-3"><Phone size={17} className="text-muted" /><dd>{viewer.phone || <button type="button" onClick={() => setEditingProfile(true)} className="text-clay underline underline-offset-4">Add phone number</button>}</dd></div>
                <div className="flex items-center gap-3"><CakeSlice size={17} className="text-muted" /><dd>{viewer.birthday ? new Date(`${viewer.birthday}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : <button type="button" onClick={() => setEditingProfile(true)} className="text-clay underline underline-offset-4">Add birthday</button>}</dd></div>
                {viewer.gender && <div className="flex items-center gap-3"><UserRound size={17} className="text-muted" /><dd className="capitalize">{viewer.gender}</dd></div>}
              </dl>
            )}
            {profileMsg && <p role="status" className={`mt-4 flex items-center gap-2 text-[13px] ${profileMsg.ok ? 'text-sage' : 'text-clay'}`}>{profileMsg.ok && <Check size={14} />}{profileMsg.text}</p>}
          </section>

          {/* Addresses */}
          <section className="card p-5 sm:p-8">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-serif text-[26px] sm:text-[28px]"><MapPin size={20} className="text-clay" /> Addresses</h2>
              {addressMode === 'none' && <button type="button" onClick={() => setAddressMode('new')} className="btn-outline btn-sm"><Plus size={14} /> Add</button>}
            </div>
            <div className="mt-6 space-y-3">
              {addressMode === 'new' && (
                <div className="rounded-2xl border border-line bg-ivory p-5">
                  <AddressForm defaultName={viewer.name} defaultPhone={viewer.phone} onDone={() => { setAddressMode('none'); router.refresh(); }} onCancel={() => setAddressMode('none')} />
                </div>
              )}
              {addresses.map((a) => addressMode === a.id ? (
                <div key={a.id} className="rounded-2xl border border-line bg-ivory p-5">
                  <AddressForm address={a} onDone={() => { setAddressMode('none'); router.refresh(); }} onCancel={() => setAddressMode('none')} />
                </div>
              ) : (
                <div key={a.id} className={`rounded-2xl border p-5 ${a.isDefault ? 'border-clay/40 bg-clay/[.03]' : 'border-line'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-[14px] leading-6">
                      <p className="flex items-center gap-2 font-medium text-ink">{a.label}{a.isDefault && <span className="inline-flex items-center gap-1 rounded-full bg-clay px-2 py-0.5 text-[11px] font-normal text-white"><Star size={10} fill="currentColor" /> Default</span>}</p>
                      <p className="mt-1 text-cocoa-soft">{a.recipientName} · {a.phone}</p>
                      <p className="text-muted">{[a.line1, a.line2, a.landmark].filter(Boolean).join(', ')}</p>
                      <p className="text-muted">{a.city}, {a.state} {a.pincode}</p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button type="button" onClick={() => setAddressMode(a.id)} className="icon-btn h-9 w-9" aria-label="Edit address"><PencilLine size={15} /></button>
                      <button type="button" onClick={async () => { if (confirm('Delete this address?')) { try { unwrap(await deleteAddress(a.id)); router.refresh(); } catch (e) { alert(e instanceof Error ? e.message : 'Could not delete.'); } } }} className="icon-btn h-9 w-9 hover:text-clay" aria-label="Delete address"><Trash2 size={15} /></button>
                    </div>
                  </div>
                  {!a.isDefault && <button type="button" onClick={async () => { try { unwrap(await setDefaultAddress(a.id)); router.refresh(); } catch (e) { alert(e instanceof Error ? e.message : 'Could not update.'); } }} className="mt-3 text-[13px] text-clay underline underline-offset-4">Set as default</button>}
                </div>
              ))}
              {addresses.length === 0 && addressMode !== 'new' && (
                <p className="rounded-2xl bg-cream/60 p-5 text-center text-[14px] text-muted">No saved addresses yet. Add one for one-tap checkout.</p>
              )}
            </div>
          </section>
        </div>

        {/* Orders */}
        <section id="orders" className="scroll-mt-24">
          <h2 className="flex items-center gap-2 font-serif text-[32px]"><Package size={22} className="text-clay" /> My orders</h2>
          <div className="mt-6 space-y-3">
            {orders.length ? orders.map((o) => <OrderCard key={o.id} order={o} />) : (
              <div className="flex flex-col items-center rounded-[24px] border border-dashed border-taupe/60 px-6 py-16 text-center">
                <Package size={28} strokeWidth={1.3} className="text-taupe" />
                <p className="mt-4 font-serif text-[26px]">No orders yet</p>
                <p className="mt-1 text-[14px] text-muted">When you place an order while signed in, it will appear here.</p>
                <Link href="/collections" className="btn-primary mt-6">Start shopping</Link>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
