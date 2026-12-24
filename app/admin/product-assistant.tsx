'use client';
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUp, Check, ImagePlus, Loader2, RotateCcw, Sparkles, X } from 'lucide-react';
import { askProductAssistant, type AssistantProposal } from './actions/assistant';
import { createProduct, toggleProductPublished, updateProduct } from './actions/products';
import { unwrap } from '@/lib/action-result';
import { PRODUCT_KINDS } from '@/lib/products';

type Msg = { role: 'user' | 'assistant'; content: string; photos?: string[]; proposal?: AssistantProposal | null; applied?: string };
type Photo = { file: File; url: string };

const MAX_PHOTOS = 6;
const WELCOME: Msg = {
  role: 'assistant',
  content: 'Salaam! Send me photos and a line like “new black nida abaya, ₹2499, sizes 52 to 58” — I’ll fill in the rest. You can also say “mark the sand open abaya as sold out” or “make a gift box with the onyx abaya and a matching hijab for ₹2999”.',
};
const SUGGESTIONS = [
  'New abaya from these photos, ₹',
  'Mark … as sold out',
  'Change the price of … to ₹',
  'Make a gift hamper with … for ₹',
];

/** Shrinks a phone photo to ≤1600px JPEG so uploads are quick and stay within limits. */
async function compress(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) throw new Error('Only photos can be attached.');
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    if (!blob) throw new Error();
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch {
    if (['image/jpeg', 'image/png', 'image/webp'].includes(file.type) && file.size <= 4 * 1024 * 1024) return file;
    throw new Error(`Couldn’t read “${file.name}”. Try a JPEG or PNG photo.`);
  }
}

const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;

function ProposalCard({ proposal, photos, busy, applied, onApply, onDiscard }: {
  proposal: AssistantProposal; photos: Photo[]; busy: boolean; applied?: string;
  onApply: (publish: boolean) => void; onDiscard: () => void;
}) {
  const creating = proposal.operation === 'create';
  const willHavePhoto = photos.length > 0 || Boolean(proposal.currentImage);
  const shownPhotos = photos.length ? photos.map((p) => p.url) : proposal.currentImage ? [proposal.currentImage] : [];
  const rows: [string, string][] = [
    ['Type', PRODUCT_KINDS.find((k) => k.value === proposal.kind)?.label ?? proposal.kind],
    ['Collection', proposal.category],
    ['Price', `${rupees(proposal.price)}${proposal.compareAt ? `  (was ${rupees(proposal.compareAt)})` : ''}`],
    ['Fabric', proposal.fabric],
    ...(proposal.kind !== 'hamper' ? [['Sizes', proposal.sizes.length ? proposal.sizes.join(' · ') : 'Free size'] as [string, string]] : []),
    ['Colour', proposal.color],
    ['Pattern', proposal.pattern],
    ['Stock', proposal.inStock ? 'In stock' : 'Sold out'],
    ...(proposal.bundleNames.length ? [['Inside the hamper', proposal.bundleNames.join(', ')] as [string, string]] : []),
    ['Care', proposal.careInstructions],
    ['How to wear', proposal.wearInstructions],
    ['Tags', proposal.tags.join(', ')],
  ];
  const photoNote = proposal.photoUse === 'replace_main' ? 'The first photo becomes the main photo.'
    : proposal.photoUse === 'add_to_gallery' ? 'Photos will be added to this item’s gallery.' : '';

  return (
    <div className="mt-3 overflow-hidden rounded-[22px] border border-line bg-white shadow-soft">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-cream/60 px-4 py-2.5">
        <span className="text-[11px] uppercase tracking-[.18em] text-muted">{creating ? 'New item — preview' : 'Change — preview'}</span>
        {!creating && <span className="text-[11.5px] text-muted">{proposal.currentlyLive ? 'Live on store' : 'Draft'}</span>}
      </div>
      <div className="p-4">
        {shownPhotos.length > 0 && (
          <div className="no-scrollbar -mx-1 mb-4 flex gap-2 overflow-x-auto px-1">
            {shownPhotos.map((src, i) => <img key={src} src={src} alt="" className={`h-24 w-20 shrink-0 rounded-xl object-cover ${i === 0 ? 'ring-2 ring-clay' : ''}`} />)}
          </div>
        )}
        <p className="font-serif text-[24px] leading-tight">{proposal.name}</p>
        {proposal.description && <p className="mt-2 text-[13.5px] leading-6 text-cocoa-soft">{proposal.description}</p>}
        <dl className="mt-4 grid gap-x-4 gap-y-2 text-[13px] sm:grid-cols-2">
          {rows.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-[11px] uppercase tracking-[.12em] text-muted">{label}</dt>
              <dd className={value ? 'text-ink' : 'italic text-muted'}>{value || 'not set'}</dd>
            </div>
          ))}
        </dl>
        {photoNote && <p className="mt-3 text-[12.5px] text-muted">{photoNote}</p>}

        {applied ? (
          <p className="mt-4 flex items-center gap-2 rounded-2xl bg-sage/10 px-4 py-3 text-[13.5px] text-sage"><Check size={16} /> {applied}</p>
        ) : (
          <div className="mt-5 flex flex-wrap gap-2">
            {creating ? (
              <>
                <button type="button" disabled={busy || !willHavePhoto} onClick={() => onApply(true)} className="btn-primary btn-sm h-11 flex-1 sm:flex-none">
                  {busy ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />} Publish now
                </button>
                <button type="button" disabled={busy} onClick={() => onApply(false)} className="btn-outline btn-sm h-11 flex-1 sm:flex-none">Save as draft</button>
              </>
            ) : (
              <button type="button" disabled={busy} onClick={() => onApply(proposal.publish)} className="btn-primary btn-sm h-11 flex-1 sm:flex-none">
                {busy ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />} Apply change
              </button>
            )}
            <button type="button" disabled={busy} onClick={onDiscard} className="btn-sm h-11 px-3 text-muted hover:text-ink">Not this</button>
            {creating && !willHavePhoto && <p className="w-full text-[12.5px] text-muted">Add a photo to publish — or save it as a draft for now.</p>}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProductAssistant({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [messages, setMessages] = useState<Msg[]>([WELCOME]);
  const [photos, setPhotos] = useState<Photo[]>([]); // stay attached to the current draft until applied or cleared
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const latestProposalIndex = messages.reduce((found, m, i) => (m.proposal && !m.applied ? i : found), -1);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, busy]);

  async function addPhotos(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!files.length) return;
    setError('');
    setPreparing(true);
    try {
      const room = MAX_PHOTOS - photos.length;
      if (files.length > room) setError(`Only ${MAX_PHOTOS} photos at a time — I kept the first ${Math.max(room, 0)}.`);
      const ready = await Promise.all(files.slice(0, Math.max(room, 0)).map(compress));
      setPhotos((current) => [...current, ...ready.map((file) => ({ file, url: URL.createObjectURL(file) }))]);
    } catch (photoError) {
      setError(photoError instanceof Error ? photoError.message : 'Couldn’t add that photo.');
    } finally {
      setPreparing(false);
    }
  }

  function removePhoto(url: string) {
    URL.revokeObjectURL(url);
    setPhotos((current) => current.filter((p) => p.url !== url));
  }

  async function send(event?: FormEvent) {
    event?.preventDefault();
    const text = input.trim() || (photos.length ? 'Here are the photos.' : '');
    if (!text || busy || preparing) return;
    const userMsg: Msg = { role: 'user', content: text, photos: photos.map((p) => p.url) };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput('');
    setError('');
    setBusy(true);
    try {
      const history = next.slice(-14).map((m) => ({
        role: m.role,
        // Earlier proposals are summarised so the model can refine them ("make it ₹549 instead").
        content: (m.proposal ? `${m.content}\n[Proposal shown: ${JSON.stringify({ ...m.proposal, currentGallery: undefined, currentImage: undefined })}]${m.applied ? ` [Applied: ${m.applied}]` : ''}` : m.content).slice(0, 3000),
      }));
      const formData = new FormData();
      formData.set('history', JSON.stringify(history));
      photos.forEach((p) => formData.append('photos', p.file));
      const result = unwrap(await askProductAssistant(formData));
      setMessages([...next, { role: 'assistant', content: result.reply, proposal: result.proposal }]);
    } catch (askError) {
      setError(askError instanceof Error ? askError.message : 'The assistant couldn’t answer. Try again.');
      setMessages(messages);
      setInput(text);
    } finally {
      setBusy(false);
    }
  }

  async function apply(index: number, publish: boolean) {
    const proposal = messages[index]?.proposal;
    if (!proposal || busy) return;
    setBusy(true);
    setError('');
    try {
      const f = new FormData();
      f.set('name', proposal.name);
      f.set('slug', proposal.slug);
      f.set('price', String(proposal.price));
      f.set('compareAt', proposal.compareAt ? String(proposal.compareAt) : '');
      f.set('category', proposal.category);
      f.set('kind', proposal.kind);
      f.set('description', proposal.description);
      f.set('color', proposal.color);
      f.set('pattern', proposal.pattern);
      f.set('fabric', proposal.fabric);
      f.set('wearInstructions', proposal.wearInstructions);
      f.set('careInstructions', proposal.careInstructions);
      f.set('tags', proposal.tags.join(', '));
      f.set('sizes', proposal.sizes.join(','));
      f.set('bundleIds', JSON.stringify(proposal.bundleProductIds));
      f.set('inStockField', '1');
      if (proposal.inStock) f.set('inStock', 'on');
      f.set('featuredField', '1');
      if (proposal.featured) f.set('featured', 'on');

      const files = proposal.photoUse === 'none' ? [] : photos.map((p) => p.file);
      const replaceMain = proposal.operation === 'create' || proposal.photoUse === 'replace_main';
      f.set('imageUrl', replaceMain && files.length ? '' : proposal.currentImage);
      f.set('galleryKeep', JSON.stringify(proposal.currentGallery));
      if (replaceMain && files.length) {
        f.set('imageFile', files[0]);
        files.slice(1).forEach((file) => f.append('galleryFiles', file));
      } else {
        files.forEach((file) => f.append('galleryFiles', file));
      }

      let status: string;
      if (proposal.operation === 'create') {
        if (publish) f.set('publish', 'on');
        unwrap(await createProduct(f));
        status = publish ? 'Added to your store — it’s live now.' : 'Saved as a draft. Publish it from Products whenever you’re ready.';
      } else {
        f.set('id', proposal.productId!);
        unwrap(await updateProduct(f));
        status = 'Changes saved.';
        if (publish !== proposal.currentlyLive) {
          unwrap(await toggleProductPublished(proposal.productId!, publish));
          status = publish ? 'Changes saved and the item is live.' : 'Changes saved and the item is hidden from the store.';
        }
      }
      photos.forEach((p) => URL.revokeObjectURL(p.url));
      setPhotos([]);
      setMessages((current) => current.map((m, i) => (i === index ? { ...m, applied: status } : m)));
      router.refresh();
    } catch (applyError) {
      setError(applyError instanceof Error ? applyError.message : 'Couldn’t apply that change.');
    } finally {
      setBusy(false);
    }
  }

  function discard(index: number) {
    setMessages((current) => [...current.map((m, i) => (i === index ? { ...m, proposal: null } : m)),
      { role: 'assistant', content: 'No problem — tell me what to change.' }]);
  }

  function reset() {
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    setPhotos([]);
    setMessages([WELCOME]);
    setError('');
  }

  if (!configured) {
    return (
      <div className="card p-6 sm:p-8">
        <h2 className="flex items-center gap-2 font-serif text-[28px]"><Sparkles size={20} className="text-clay" /> AI assistant</h2>
        <p className="mt-3 max-w-xl text-[14px] leading-7 text-muted">Add products by sending photos and a sentence. It’s free — it just needs a Google AI key once:</p>
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-[14px] leading-6 text-cocoa-soft">
          <li>Open <strong>aistudio.google.com</strong>, sign in with Google and press <strong>Get API key → Create API key</strong>. No card needed.</li>
          <li>In Vercel → Settings → Environment Variables add <code className="rounded bg-cream px-1">GEMINI_API_KEY</code> (type <strong>Secret</strong>) with that key.</li>
          <li>Redeploy. This page turns into the chat.</li>
        </ol>
      </div>
    );
  }

  return (
    <div className="card flex h-[calc(100dvh-11rem)] min-h-[520px] flex-col overflow-hidden sm:h-[calc(100dvh-9rem)]">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-6">
        <div>
          <h2 className="flex items-center gap-2 font-serif text-[22px] sm:text-[26px]"><Sparkles size={18} className="text-clay" /> AI assistant</h2>
          <p className="text-[12px] text-muted">Nothing changes until you tap a button. Don’t share customer details here.</p>
        </div>
        <button type="button" onClick={reset} disabled={busy} className="btn-outline btn-sm shrink-0"><RotateCcw size={13} /> New chat</button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
        {messages.map((m, i) => (
          <div key={i} className={m.role === 'user' ? 'flex flex-col items-end' : ''}>
            {m.photos && m.photos.length > 0 && (
              <div className="mb-1.5 flex flex-wrap justify-end gap-1.5">
                {m.photos.map((src) => <img key={src} src={src} alt="" className="h-16 w-14 rounded-lg object-cover" />)}
              </div>
            )}
            <p className={`inline-block max-w-[88%] whitespace-pre-line rounded-[20px] px-4 py-2.5 text-[14.5px] leading-6 ${m.role === 'user' ? 'rounded-br-md bg-cocoa text-ivory' : 'rounded-bl-md bg-cream text-ink'}`}>{m.content}</p>
            {m.proposal && (i === latestProposalIndex || m.applied) && (
              <ProposalCard proposal={m.proposal} photos={m.applied ? [] : photos} busy={busy} applied={m.applied}
                onApply={(publish) => apply(i, publish)} onDiscard={() => discard(i)} />
            )}
          </div>
        ))}
        {busy && <p className="inline-flex items-center gap-2 rounded-[20px] bg-cream px-4 py-2.5 text-[14px] text-muted"><Loader2 size={15} className="animate-spin" /> Working on it…</p>}
        <div ref={endRef} />
      </div>

      <div className="border-t border-line bg-ivory/60 p-3 sm:p-4">
        {messages.length <= 1 && !input && (
          <div className="no-scrollbar mb-2 flex gap-2 overflow-x-auto">
            {SUGGESTIONS.map((s) => <button key={s} type="button" onClick={() => setInput(s)} className="chip">{s}</button>)}
          </div>
        )}
        {photos.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {photos.map((p, i) => (
              <span key={p.url} className="relative">
                <img src={p.url} alt="" className={`h-16 w-14 rounded-lg object-cover ${i === 0 ? 'ring-2 ring-clay' : ''}`} />
                <button type="button" onClick={() => removePhoto(p.url)} aria-label="Remove photo" className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-white"><X size={11} /></button>
              </span>
            ))}
          </div>
        )}
        {error && <p role="alert" className="mb-2 rounded-xl bg-clay/10 px-3 py-2 text-[13px] text-clay">{error}</p>}
        <form onSubmit={send} className="flex items-end gap-2">
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={addPhotos} />
          <button type="button" onClick={() => fileRef.current?.click()} disabled={busy || preparing || photos.length >= MAX_PHOTOS} aria-label="Add photos"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line bg-white text-cocoa transition hover:border-cocoa/40 disabled:opacity-50">
            {preparing ? <Loader2 size={19} className="animate-spin" /> : <ImagePlus size={19} />}
          </button>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={1} maxLength={1500}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && window.matchMedia('(pointer: fine)').matches) { e.preventDefault(); void send(); } }}
            placeholder={photos.length ? 'Add details — price, fabric…' : 'Type or add photos…'}
            className="field max-h-32 min-h-12 flex-1 resize-none rounded-[24px] py-3" />
          <button type="submit" disabled={busy || preparing || (!input.trim() && !photos.length)} aria-label="Send"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-cocoa text-ivory transition hover:bg-ink disabled:opacity-40">
            <ArrowUp size={19} />
          </button>
        </form>
      </div>
    </div>
  );
}
