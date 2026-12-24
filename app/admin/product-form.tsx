'use client';
/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Check, Gift, ImagePlus, Ruler, Search, Sparkles, X } from 'lucide-react';
import { createProduct, updateProduct } from './actions/products';
import { PRODUCT_KINDS, SIZE_PRESETS, money, normaliseSizes, type ProductKind } from '@/lib/products';
import type { AdminProduct } from './admin-dashboard';
import { unwrap } from '@/lib/action-result';

const FABRICS: Record<'abaya' | 'hijab', string[]> = {
  abaya: ['Nida', 'Crepe', 'Korean nida', 'Zoom', 'Linen', 'Chiffon', 'Georgette', 'Jersey', 'Satin', 'Velvet'],
  hijab: ['Chiffon', 'Georgette', 'Modal', 'Satin', 'Cotton', 'Jersey', 'Crinkle', 'Pashmina'],
};
const CATEGORY_SUGGESTIONS: Record<ProductKind, string[]> = {
  abaya: ['Everyday abayas', 'Open abayas', 'Closed abayas', 'Embroidered abayas', 'Kaftan abayas', 'Occasion abayas'],
  hijab: ['Hijabs', 'Chiffon hijabs', 'Modal hijabs', 'Satin hijabs', 'Matching scarves'],
  accessory: ['Accessories', 'Undercaps', 'Hijab pins', 'Magnets', 'Brooches', 'Belts'],
  hamper: ['Gift Hampers', 'Eid Hampers', 'Bridal Hampers'],
};
const okType = (f: File) => ['image/jpeg', 'image/png', 'image/webp'].includes(f.type) && f.size <= 5 * 1024 * 1024;
const makeSlug = (v: string) => v.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 140);

export default function ProductEditor({ product, initialKind, allProducts, categories, onClose, onSaved }: {
  product?: AdminProduct; initialKind: ProductKind; allProducts: AdminProduct[]; categories: string[]; onClose: () => void; onSaved: () => void;
}) {
  const [kind, setKind] = useState<ProductKind>(product?.kind ?? initialKind);
  const [name, setName] = useState(product?.name ?? '');
  const [slug, setSlug] = useState(product?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(Boolean(product));
  const [price, setPrice] = useState(product ? String(product.price) : '');
  const [category, setCategory] = useState(product?.category ?? (initialKind === 'hamper' ? 'Gift Hampers' : initialKind === 'accessory' ? 'Accessories' : ''));
  const [fabric, setFabric] = useState(product?.fabric ?? '');
  const [sizes, setSizes] = useState<string[]>(product?.sizes ?? (initialKind === 'abaya' ? SIZE_PRESETS[0].sizes : []));
  const [sizeDraft, setSizeDraft] = useState('');
  const [mainFile, setMainFile] = useState<File | null>(null);
  const [mainPreview, setMainPreview] = useState(product?.image ?? '');
  const [gallery, setGallery] = useState<string[]>(product?.gallery ?? []);
  const [newFiles, setNewFiles] = useState<{ file: File; url: string }[]>([]);
  const [bundle, setBundle] = useState<string[]>(product?.bundleProductIds ?? []);
  const [bundleQuery, setBundleQuery] = useState('');
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const mainInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', esc); document.body.style.overflow = ''; };
  }, [onClose]);

  const bundleCandidates = useMemo(() => allProducts.filter((p) => p.kind !== 'hamper' && p.id !== product?.id
    && (!bundleQuery || p.name.toLowerCase().includes(bundleQuery.toLowerCase()))), [allProducts, product?.id, bundleQuery]);
  const bundleValue = bundle.reduce((s, id) => s + (allProducts.find((p) => p.id === id)?.price ?? 0), 0);
  const priceNum = Number(price) || 0;

  function pickMain(file?: File) {
    if (!file) return;
    if (!okType(file)) { setError('Photos must be JPEG, PNG or WebP, up to 5 MB.'); return; }
    setError('');
    setMainFile(file);
    setMainPreview(URL.createObjectURL(file));
  }
  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const files = Array.from(event.dataTransfer.files).filter(okType);
    if (!files.length) return;
    if (!mainPreview) { pickMain(files[0]); files.shift(); }
    addGalleryFiles(files);
  }
  function addGalleryFiles(files: File[]) {
    const valid = files.filter(okType);
    if (valid.length !== files.length) setError('Some photos were skipped — use JPEG, PNG or WebP under 5 MB.');
    setNewFiles((current) => [...current, ...valid.map((file) => ({ file, url: URL.createObjectURL(file) }))].slice(0, 8 - gallery.length));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    fd.set('kind', kind);
    fd.set('slug', slug || makeSlug(name));
    fd.set('category', category);
    fd.set('fabric', fabric);
    fd.set('sizes', kind === 'hamper' ? '' : sizes.join(','));
    fd.set('inStockField', '1');
    fd.set('featuredField', '1');
    fd.set('galleryKeep', JSON.stringify(gallery));
    fd.set('bundleIds', JSON.stringify(kind === 'hamper' ? bundle : []));
    fd.delete('imageFile');
    if (mainFile) fd.set('imageFile', mainFile);
    else fd.set('imageUrl', product?.image && mainPreview === product.image ? product.image : (String(fd.get('imageUrl') || '') || ''));
    fd.delete('galleryFiles');
    newFiles.forEach(({ file }) => fd.append('galleryFiles', file));
    if (product) fd.set('id', product.id);
    if (kind === 'hamper' && bundle.length === 0 && !String(fd.get('description') || '').trim()) {
      setError('Pick the items inside this hamper, or describe its contents.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (product) unwrap(await updateProduct(fd)); else unwrap(await createProduct(fd));
      onSaved();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save.');
    } finally {
      setBusy(false);
    }
  }

  const isWear = kind === 'abaya' || kind === 'hijab';
  const fabricPicks = kind === 'abaya' || kind === 'hijab' ? FABRICS[kind] : [];
  const kindWord = PRODUCT_KINDS.find((k) => k.value === kind)?.label.toLowerCase() ?? 'item';
  // Rendered into <body> above the dashboard's header and phone tab bar, so nothing covers the form.
  if (!mounted) return null;
  return createPortal(
    <div className="fixed inset-0 z-[60]">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 animate-fade-in bg-ink/40 backdrop-blur-sm" />
      <form onSubmit={submit} className="absolute inset-y-0 right-0 flex w-full max-w-2xl animate-slide-in flex-col bg-ivory shadow-lift">
        <header className="flex items-center justify-between border-b border-line px-6 py-4">
          <div>
            <p className="eyebrow">{product ? 'Edit product' : 'New product'}</p>
            <h2 className="font-serif text-[28px] leading-tight">{name || `Untitled ${kindWord}`}</h2>
          </div>
          <button type="button" onClick={onClose} className="icon-btn" aria-label="Close"><X size={20} /></button>
        </header>

        <div className="flex-1 space-y-8 overflow-y-auto px-5 py-6 sm:px-6">
          {/* Type */}
          <section>
            <p className="label">What are you adding?</p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PRODUCT_KINDS.map((k) => (
                <button key={k.value} type="button" onClick={() => {
                  setKind(k.value);
                  if (!category || Object.values(CATEGORY_SUGGESTIONS).flat().includes(category)) setCategory(CATEGORY_SUGGESTIONS[k.value][0]);
                  if (k.value === 'abaya' && sizes.length === 0 && !product) setSizes(SIZE_PRESETS[0].sizes);
                  if (k.value !== 'abaya' && !product) setSizes([]);
                }}
                  className={`rounded-2xl border p-3 text-left text-[13.5px] transition ${kind === k.value ? 'border-cocoa bg-white ring-1 ring-cocoa' : 'border-line hover:border-taupe'}`}>
                  {k.value === 'hamper' ? <Gift size={18} className="text-clay" /> : <Sparkles size={18} className="text-clay" />}
                  <span className="mt-2 block font-medium">{k.label}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Photos */}
          <section>
            <p className="label">Photos <span className="text-muted">— first is the main photo; add up to 8 more</span></p>
            <div onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={onDrop}
              className={`mt-2 grid grid-cols-4 gap-2 rounded-2xl border-2 border-dashed p-2 transition ${dragging ? 'border-clay bg-clay/5' : 'border-line'}`}>
              <button type="button" onClick={() => mainInput.current?.click()} className="relative col-span-2 row-span-2 aspect-square overflow-hidden rounded-xl bg-cream">
                {mainPreview ? <img src={mainPreview} alt="Main" className="h-full w-full object-cover" /> : (
                  <span className="flex h-full flex-col items-center justify-center gap-2 text-[13px] text-muted"><ImagePlus size={26} className="text-taupe" />Main photo<span className="text-[11.5px]">Click or drop images</span></span>
                )}
                {mainPreview && <span className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px]">Main · change</span>}
              </button>
              {gallery.map((src) => (
                <div key={src} className="group relative aspect-square overflow-hidden rounded-xl bg-cream">
                  <img src={src} alt="" className="h-full w-full object-cover" />
                  <button type="button" onClick={() => setGallery((g) => g.filter((s) => s !== src))} className="absolute right-1 top-1 rounded-full bg-white/90 p-1 opacity-0 transition group-hover:opacity-100" aria-label="Remove photo"><X size={12} /></button>
                </div>
              ))}
              {newFiles.map(({ url }) => (
                <div key={url} className="group relative aspect-square overflow-hidden rounded-xl bg-cream ring-2 ring-sage/50">
                  <img src={url} alt="" className="h-full w-full object-cover" />
                  <button type="button" onClick={() => setNewFiles((f) => f.filter((x) => x.url !== url))} className="absolute right-1 top-1 rounded-full bg-white/90 p-1" aria-label="Remove photo"><X size={12} /></button>
                </div>
              ))}
              {gallery.length + newFiles.length < 8 && (
                <button type="button" onClick={() => galleryInput.current?.click()} className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl bg-white text-[11.5px] text-muted transition hover:bg-cream">
                  <ImagePlus size={18} /> Add more
                </button>
              )}
            </div>
            <input ref={mainInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e: ChangeEvent<HTMLInputElement>) => pickMain(e.target.files?.[0])} />
            <input ref={galleryInput} type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { addGalleryFiles(Array.from(e.target.files ?? [])); e.target.value = ''; }} />
            <details className="mt-2 text-[12.5px] text-muted"><summary className="cursor-pointer">Use an image link instead</summary>
              <input name="imageUrl" defaultValue={product?.image ?? ''} placeholder="https://… or /images/…" className="field" onBlur={(e) => { if (e.target.value && !mainFile) setMainPreview(e.target.value); }} />
            </details>
          </section>

          {/* Basics */}
          <section className="grid gap-4 sm:grid-cols-2">
            <label className="label sm:col-span-2">Name
              <input required name="name" value={name} onChange={(e) => { setName(e.target.value); if (!slugTouched) setSlug(makeSlug(e.target.value)); }} placeholder={kind === 'hamper' ? 'Eid Gift Box' : kind === 'accessory' ? 'Satin Undercap' : kind === 'hijab' ? 'Chiffon Hijab — Mocha' : 'Classic Nida Abaya — Onyx'} className="field" />
            </label>
            <label className="label">Price (₹)
              <input required name="price" type="number" min="1" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="499" className="field" />
            </label>
            <label className="label">“Was” price (₹) <span className="text-muted">optional</span>
              <input name="compareAt" type="number" min="1" step="0.01" defaultValue={product?.compareAt ?? ''} placeholder="Shows a sale tag" className="field" />
            </label>
            <label className="label">Category
              <input required list="category-list" value={category} onChange={(e) => setCategory(e.target.value)} placeholder={CATEGORY_SUGGESTIONS[kind][0]} className="field" />
              <datalist id="category-list">{Array.from(new Set([...CATEGORY_SUGGESTIONS[kind], ...categories])).map((c) => <option key={c} value={c} />)}</datalist>
            </label>
            <label className="label">Colour
              <input name="color" defaultValue={product?.color} placeholder={kind === 'hamper' ? 'Assorted' : kind === 'abaya' ? 'Onyx black' : 'Mocha brown'} className="field" />
            </label>
            <label className="label sm:col-span-2">Store link
              <div className="mt-1.5 flex items-center rounded-xl border border-line bg-white px-4 text-[14px] focus-within:border-clay">
                <span className="text-muted">/products/</span>
                <input value={slug} onChange={(e) => { setSlug(makeSlug(e.target.value)); setSlugTouched(true); }} className="w-full bg-transparent py-3 outline-none" placeholder="auto-from-name" />
              </div>
            </label>
          </section>

          {/* Fabric */}
          {kind !== 'hamper' && (
            <section className="space-y-4">
              <div>
                <p className="label">{isWear ? 'Fabric / cloth' : 'Material'}</p>
                {fabricPicks.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {fabricPicks.map((f) => (
                      <button key={f} type="button" onClick={() => setFabric(f)} className={`rounded-full border px-3 py-1.5 text-[12.5px] transition ${fabric.toLowerCase().startsWith(f.toLowerCase()) ? 'border-cocoa bg-cocoa text-white' : 'border-line bg-white hover:border-taupe'}`}>{f}</button>
                    ))}
                  </div>
                )}
                <input value={fabric} onChange={(e) => setFabric(e.target.value)} placeholder={kind === 'abaya' ? 'e.g. Premium Korean nida, light & flowy, comes with matching scarf' : isWear ? 'e.g. Premium chiffon, 180 × 70 cm' : 'e.g. Stretch cotton-lycra'} className="field" />
              </div>
              <div>
                <p className="label flex items-center gap-1.5"><Ruler size={14} className="text-clay" /> Sizes customers choose from <span className="text-muted">— leave empty for free size</span></p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {SIZE_PRESETS.map((preset) => {
                    const on = preset.sizes.join(',') === sizes.join(',');
                    return <button key={preset.label} type="button" onClick={() => setSizes(preset.sizes)} className={`rounded-full border px-3 py-1.5 text-[12.5px] transition ${on ? 'border-cocoa bg-cocoa text-white' : 'border-line bg-white hover:border-taupe'}`}>{preset.label}</button>;
                  })}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl border border-line bg-white p-2">
                  {sizes.map((size) => (
                    <span key={size} className="inline-flex items-center gap-1 rounded-full bg-cream px-3 py-1 text-[13px]">
                      {size}
                      <button type="button" onClick={() => setSizes((all) => all.filter((x) => x !== size))} aria-label={`Remove size ${size}`} className="text-muted hover:text-clay"><X size={12} /></button>
                    </span>
                  ))}
                  {sizes.length === 0 && <span className="px-1 text-[13px] text-muted">Free size — customers won&apos;t be asked</span>}
                  <input value={sizeDraft} onChange={(e) => setSizeDraft(e.target.value)} maxLength={12}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); if (sizeDraft.trim()) { setSizes((all) => normaliseSizes([...all, sizeDraft])); setSizeDraft(''); } } }}
                    onBlur={() => { if (sizeDraft.trim()) { setSizes((all) => normaliseSizes([...all, sizeDraft])); setSizeDraft(''); } }}
                    placeholder="Add size…" className="min-w-[90px] flex-1 bg-transparent px-1 py-1 text-[13px] outline-none" />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="label">Pattern<input name="pattern" defaultValue={product?.pattern} placeholder="Solid, printed, striped…" className="field" /></label>
                <label className="label">Tags <span className="text-muted">comma separated</span><input name="tags" defaultValue={product?.tags.join(', ')} placeholder="everyday, neutral, breathable" className="field" /></label>
              </div>
            </section>
          )}

          {/* Hamper builder */}
          {kind === 'hamper' && (
            <section className="rounded-[22px] border border-line bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-2 font-medium"><Gift size={17} className="text-clay" /> What&apos;s inside</p>
                <p className="text-[13px] text-muted">{bundle.length} picked · worth {money(bundleValue)}</p>
              </div>
              <label className="relative mt-3 block"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input value={bundleQuery} onChange={(e) => setBundleQuery(e.target.value)} placeholder="Search abayas, hijabs & accessories" className="h-10 w-full rounded-xl border border-line pl-9 pr-3 text-[13.5px] outline-none focus:border-clay" /></label>
              <div className="mt-3 grid max-h-72 gap-2 overflow-y-auto sm:grid-cols-2">
                {bundleCandidates.map((p) => {
                  const on = bundle.includes(p.id);
                  return (
                    <button key={p.id} type="button" onClick={() => setBundle((b) => on ? b.filter((x) => x !== p.id) : [...b, p.id])}
                      className={`flex items-center gap-3 rounded-xl border p-2 text-left transition ${on ? 'border-clay bg-clay/5' : 'border-line hover:border-taupe'}`}>
                      <img src={p.image} alt="" className="h-12 w-10 rounded-lg object-cover" />
                      <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px]">{p.name}</span><span className="text-[12px] text-muted">{money(p.price)}{!p.active ? ' · draft' : ''}</span></span>
                      <span className={`flex h-5 w-5 items-center justify-center rounded-full border ${on ? 'border-clay bg-clay text-white' : 'border-line'}`}>{on && <Check size={12} />}</span>
                    </button>
                  );
                })}
                {bundleCandidates.length === 0 && <p className="col-span-full py-6 text-center text-[13px] text-muted">Add some abayas, hijabs or accessories first, then bundle them here.</p>}
              </div>
              {bundleValue > 0 && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-cream/70 p-3 text-[13px]">
                  <span>{priceNum > 0 && priceNum < bundleValue ? <>Customers save <strong>{money(bundleValue - priceNum)}</strong> ({Math.round((1 - priceNum / bundleValue) * 100)}%)</> : 'Tip: price the hamper a little below the items’ total.'}</span>
                  <button type="button" onClick={() => setPrice(String(Math.round(bundleValue * 0.9)))} className="rounded-full bg-cocoa px-3 py-1.5 text-[12px] text-white">Use {money(Math.round(bundleValue * 0.9))} (10% off)</button>
                </div>
              )}
              <input type="hidden" name="tags" value={product?.tags.join(', ') ?? 'gift, hamper'} />
              <input type="hidden" name="pattern" value={product?.pattern ?? ''} />
            </section>
          )}

          {/* Descriptions */}
          <section className="grid gap-4">
            <label className="label">Description {kind === 'hamper' && <span className="text-muted">— mention packaging, card, occasion</span>}
              <textarea name="description" rows={4} defaultValue={product?.description} placeholder={kind === 'hamper' ? 'A keepsake box with an everyday abaya, a matching chiffon hijab and magnetic pins — wrapped with a handwritten note.' : kind === 'abaya' ? 'Flowy, breathable and easy to wear all day…' : 'Lightweight, breathable and easy to style…'} className="field" />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="label">{isWear ? 'How to wear' : 'How to use'}<textarea name="wearInstructions" rows={3} defaultValue={product?.wearInstructions} className="field" /></label>
              <label className="label">Care instructions<textarea name="careInstructions" rows={3} defaultValue={product?.careInstructions} placeholder="Hand wash cold, dry in shade…" className="field" /></label>
            </div>
          </section>

          {/* Toggles */}
          <section className="grid gap-2 sm:grid-cols-3">
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-white p-3 text-[13.5px]"><input type="checkbox" name="inStock" defaultChecked={product?.inStock ?? true} className="h-4 w-4 accent-clay" /> In stock</label>
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-white p-3 text-[13.5px]"><input type="checkbox" name="featured" defaultChecked={product?.featured} className="h-4 w-4 accent-clay" /> Featured</label>
            {!product && <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-white p-3 text-[13.5px]"><input type="checkbox" name="publish" className="h-4 w-4 accent-clay" /> Publish now</label>}
          </section>
        </div>

        <footer className="border-t border-line bg-white px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:px-6">
          {error && <p role="alert" className="mb-3 rounded-xl bg-clay/5 p-3 text-[13px] text-clay">{error}</p>}
          <div className="flex items-center justify-between gap-3">
            <p className="text-[12.5px] text-muted">{product?.active ? 'Changes go live immediately.' : 'Drafts are only visible to you.'}</p>
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="btn-outline">Cancel</button>
              <button disabled={busy} className="btn-primary">{busy ? 'Saving…' : product ? 'Save changes' : 'Save product'}</button>
            </div>
          </div>
        </footer>
      </form>
    </div>,
    document.body,
  );
}
