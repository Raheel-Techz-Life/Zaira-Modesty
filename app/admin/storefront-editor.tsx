'use client';

/* eslint-disable @next/next/no-img-element */
import { useRef, useState } from 'react';
import { ImagePlus, Loader2, Plus, Save, Star, Trash2 } from 'lucide-react';
import type { StorefrontContent } from '@/lib/storefront-content';
import { saveStorefrontContent, uploadStorefrontImage } from './actions/storefront';
import { unwrap } from '@/lib/action-result';

type TextKey = Exclude<keyof StorefrontContent, 'sections' | 'testimonials' | 'returnWindowDays'>;
type Testimonial = StorefrontContent['testimonials'][number];
type FieldGroup = {
  title: string;
  fields: Array<{ name: TextKey; label: string; multiline?: boolean; image?: boolean }>;
};

const fieldGroups: FieldGroup[] = [
  {
    title: 'Announcement and hero',
    fields: [
      { name: 'announcement', label: 'Announcement bar' },
      { name: 'heroEyebrow', label: 'Hero eyebrow' },
      { name: 'heroTitle', label: 'Hero title' },
      { name: 'heroAccent', label: 'Hero accent line' },
      { name: 'heroBody', label: 'Hero description', multiline: true },
      { name: 'heroCta', label: 'Hero button label' },
      { name: 'heroImage', label: 'Hero photo — a tall abaya photo works best', image: true },
    ],
  },
  {
    title: 'Collection and styling',
    fields: [
      { name: 'collectionKicker', label: 'Collection eyebrow' },
      { name: 'collectionHeading', label: 'Collection heading' },
      { name: 'collectionIntro', label: 'Collection introduction', multiline: true },
      { name: 'styleHeading', label: 'Styling section heading' },
      { name: 'styleBody', label: 'Styling section copy', multiline: true },
    ],
  },
  {
    title: 'Our story',
    fields: [
      { name: 'storyKicker', label: 'Story eyebrow' },
      { name: 'storyHeading', label: 'Story heading' },
      { name: 'storyBody', label: 'Story copy', multiline: true },
      { name: 'storySecondBody', label: 'Story closing line', multiline: true },
      { name: 'storyImage', label: 'Story photo', image: true },
    ],
  },
  {
    title: 'Care, FAQs and footer',
    fields: [
      { name: 'careKicker', label: 'Care eyebrow' },
      { name: 'careHeading', label: 'Care heading' },
      { name: 'careIntro', label: 'Care introduction', multiline: true },
      { name: 'faqKicker', label: 'FAQ eyebrow' },
      { name: 'faqHeading', label: 'FAQ heading' },
      { name: 'faqIntro', label: 'FAQ introduction', multiline: true },
      { name: 'footerTagline', label: 'Footer tagline', multiline: true },
      { name: 'instagramUrl', label: 'Instagram HTTPS URL' },
    ],
  },
];

const sectionNames = [
  ['testimonials', 'Testimonials'],
  ['collection', 'Collections feature'],
  ['style', 'Styling notes'],
  ['story', 'Our story'],
  ['care', 'Care guide'],
  ['faq', 'FAQs'],
] as const;

/** Image field: shows the current photo, lets the owner upload a new one, or paste a link. */
function ImageField({ name, label, value }: { name: TextKey; label: string; value: string }) {
  const [src, setSrc] = useState(value);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);
  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      fd.set('file', file);
      setSrc(unwrap(await uploadStorefrontImage(fd)));
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Could not upload the photo.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="label">
      {label}
      <div className="mt-1.5 flex items-center gap-3">
        <img src={src || '/images/abaya-placeholder.svg'} alt="" className="h-24 w-[72px] shrink-0 rounded-lg bg-cream object-cover" />
        <div className="min-w-0 flex-1 space-y-2">
          <button type="button" onClick={() => input.current?.click()} disabled={busy} className="btn-outline btn-sm w-full">
            {busy ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />} {busy ? 'Uploading…' : 'Upload photo'}
          </button>
          <input name={name} value={src} onChange={(e) => setSrc(e.target.value)} placeholder="or paste a link" className="block w-full rounded-lg border border-line bg-white px-3 py-2 text-[12px] text-muted outline-none focus:border-clay max-sm:text-[16px]" />
        </div>
      </div>
      {error && <p role="alert" className="mt-1.5 text-[12px] text-clay">{error}</p>}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ''; }} />
    </div>
  );
}

function PageField({
  name,
  label,
  value,
  multiline,
  image,
}: {
  name: TextKey;
  label: string;
  value: string;
  multiline?: boolean;
  image?: boolean;
}) {
  if (image) return <ImageField name={name} label={label} value={value} />;
  const className = 'field';
  return (
    <label className="label">
      {label}
      {multiline ? (
        <textarea name={name} defaultValue={value} rows={3} className={className} />
      ) : (
        <input name={name} defaultValue={value} className={className} />
      )}
    </label>
  );
}

export default function StorefrontEditor({
  initialContent,
  setupError,
}: {
  initialContent: StorefrontContent;
  setupError?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [testimonials, setTestimonials] = useState<Testimonial[]>(initialContent.testimonials);
  const updateT = (i: number, patch: Partial<Testimonial>) => setTestimonials((list) => list.map((t, j) => (j === i ? { ...t, ...patch } : t)));

  async function submit(formData: FormData) {
    setBusy(true);
    setMessage('');
    setError('');
    try {
      unwrap(await saveStorefrontContent(formData));
      setMessage('Your homepage changes are saved.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save your homepage changes.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="homepage-editor" className="mt-2 scroll-mt-24 rounded-[24px] bg-white p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[9px] uppercase tracking-[.2em] text-[#94733F]">Owner workspace</p>
          <h2 className="mt-2 font-serif text-[30px]">Homepage editor</h2>
          <p className="mt-2 max-w-2xl text-xs leading-5 text-[#756D63]">
            Update the storefront copy, key imagery and section visibility. Changes are shared with visitors after saving.
          </p>
        </div>
        
      </div>

      {setupError && <p role="alert" className="mt-5 border border-[#e5c4ba] bg-[#fff7f4] p-3 text-xs leading-5 text-[#8d3f32]">{setupError}</p>}

      <form action={submit} className="mt-6">
        <div className="grid gap-6 xl:grid-cols-2">
          {fieldGroups.map((group) => (
            <fieldset key={group.title} className="min-w-0 rounded-2xl border border-line p-4 sm:p-5">
              <legend className="px-2 font-serif text-[22px] text-[#17140F]">{group.title}</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                {group.fields.map((field) => (
                  <div key={field.name} className={field.multiline ? 'sm:col-span-2' : ''}>
                    <PageField {...field} value={initialContent[field.name]} />
                  </div>
                ))}
              </div>
            </fieldset>
          ))}
        </div>

        <fieldset id="business-details" className="mt-6 scroll-mt-24 rounded-2xl border border-clay/30 bg-clay/[.03] p-4 sm:p-5">
          <legend className="px-2 font-serif text-[22px] text-[#17140F]">Business details &amp; policies</legend>
          <p className="text-[13px] leading-6 text-muted">
            Shown on the Contact, Shipping, Returns, Terms and Privacy pages. <strong>Razorpay checks these pages before it activates payments</strong>, and the name must match the PAN used for the Razorpay account.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <PageField name="legalName" label="Your full legal name (as on PAN)" value={initialContent.legalName} />
            <PageField name="contactEmail" label="Customer support email" value={initialContent.contactEmail} />
            <PageField name="contactPhone" label="Customer support phone / WhatsApp" value={initialContent.contactPhone} />
            <label className="label">Returns window (days, 0 = only damaged items)
              <input name="returnWindowDays" type="number" min={0} max={30} defaultValue={initialContent.returnWindowDays} className="field" />
            </label>
            <PageField name="dispatchTime" label="We dispatch within" value={initialContent.dispatchTime} />
            <PageField name="deliveryTime" label="Delivery usually takes" value={initialContent.deliveryTime} />
            <div className="sm:col-span-2"><PageField name="businessAddress" label="Business address (city, state, PIN is enough to start)" value={initialContent.businessAddress} multiline /></div>
          </div>
          <p className="mt-3 text-[12.5px] text-muted">See them live: <a className="underline" href="/contact" target="_blank">Contact</a> · <a className="underline" href="/policies/shipping" target="_blank">Shipping</a> · <a className="underline" href="/policies/refunds" target="_blank">Returns</a> · <a className="underline" href="/policies/terms" target="_blank">Terms</a> · <a className="underline" href="/policies/privacy" target="_blank">Privacy</a></p>
        </fieldset>

        <fieldset id="testimonials-editor" className="mt-6 scroll-mt-24 rounded-2xl border border-line p-4 sm:p-5">
          <legend className="px-2 font-serif text-[22px] text-[#17140F]">Testimonials</legend>
          <p className="text-[13px] leading-6 text-muted">Real words from real customers — copy them from Instagram DMs, WhatsApp or reviews. The section stays hidden until you add one.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <PageField name="testimonialsKicker" label="Section eyebrow" value={initialContent.testimonialsKicker} />
            <PageField name="testimonialsHeading" label="Section heading" value={initialContent.testimonialsHeading} />
          </div>
          <input type="hidden" name="testimonials" value={JSON.stringify(testimonials)} />
          <div className="mt-5 space-y-3">
            {testimonials.map((t, i) => (
              <div key={i} className="rounded-2xl bg-cream/60 p-4">
                <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                  <label className="label">Customer name<input value={t.name} onChange={(e) => updateT(i, { name: e.target.value })} placeholder="Ayesha K." className="field" required /></label>
                  <label className="label">City (optional)<input value={t.place} onChange={(e) => updateT(i, { place: e.target.value })} placeholder="Bengaluru" className="field" /></label>
                  <div className="label">Rating
                    <div className="flex h-12 items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button key={n} type="button" aria-label={`${n} stars`} onClick={() => updateT(i, { rating: n })} className="p-1 text-taupe transition hover:scale-110">
                          <Star size={20} fill={n <= t.rating ? 'currentColor' : 'none'} />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <label className="label mt-3">What they said<textarea value={t.quote} onChange={(e) => updateT(i, { quote: e.target.value })} rows={3} maxLength={400} placeholder="The chiffon is so soft and doesn't slip all day…" className="field" required /></label>
                <button type="button" onClick={() => setTestimonials((list) => list.filter((_, j) => j !== i))} className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] text-clay hover:underline"><Trash2 size={13} /> Remove</button>
              </div>
            ))}
          </div>
          {testimonials.length < 12 && (
            <button type="button" onClick={() => setTestimonials((list) => [...list, { name: '', place: '', quote: '', rating: 5 }])} className="btn-outline btn-sm mt-4"><Plus size={14} /> Add testimonial</button>
          )}
        </fieldset>

        <fieldset className="mt-6 rounded-2xl border border-line p-4 sm:p-5">
          <legend className="px-2 font-serif text-[22px] text-[#17140F]">Visible homepage sections</legend>
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            {sectionNames.map(([key, label]) => (
              <label key={key} className="inline-flex items-center gap-2 text-xs text-[#3B352E]">
                <input type="checkbox" name={`section.${key}`} defaultChecked={initialContent.sections[key]} className="accent-[#17140F]" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        {message && <p role="status" className="mt-4 text-xs text-[#536b45]">{message}</p>}
        {error && <p role="alert" className="mt-4 text-xs text-red-700">{error}</p>}
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button type="submit" disabled={busy || Boolean(setupError)} className="inline-flex items-center gap-2 btn-primary transition hover:bg-[#3B352E] disabled:cursor-not-allowed disabled:opacity-50">
            <Save size={14} /> {busy ? 'Saving…' : 'Save homepage'}
          </button>
          <p className="text-[10px] leading-5 text-[#756D63]">The owner’s Google account must have the database admin role to save changes.</p>
        </div>
      </form>
    </section>
  );
}
