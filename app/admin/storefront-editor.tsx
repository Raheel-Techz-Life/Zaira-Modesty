'use client';

import { useState } from 'react';
import { Save } from 'lucide-react';
import type { StorefrontContent } from '@/lib/storefront-content';
import { saveStorefrontContent } from './actions/storefront';

type TextKey = Exclude<keyof StorefrontContent, 'sections'>;
type FieldGroup = {
  title: string;
  fields: Array<{ name: TextKey; label: string; multiline?: boolean }>;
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
      { name: 'storyImage', label: 'Story image path or HTTPS URL' },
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
  ['collection', 'Collections feature'],
  ['style', 'Styling notes'],
  ['story', 'Our story'],
  ['care', 'Care guide'],
  ['faq', 'FAQs'],
] as const;

function PageField({
  name,
  label,
  value,
  multiline,
}: {
  name: TextKey;
  label: string;
  value: string;
  multiline?: boolean;
}) {
  const className = 'mt-2 block w-full border border-[#ded5cd] bg-white px-3 py-2.5 text-sm text-[#302823] outline-none focus:border-[#9a6554]';
  return (
    <label className="block text-[10px] uppercase tracking-[.12em] text-[#786d64]">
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

  async function submit(formData: FormData) {
    setBusy(true);
    setMessage('');
    setError('');
    try {
      await saveStorefrontContent(formData);
      setMessage('Your homepage changes are saved.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save your homepage changes.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="homepage-editor" className="mt-2 scroll-mt-24 border border-[#e8e2dc] bg-white p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[9px] uppercase tracking-[.2em] text-[#a26754]">Owner workspace</p>
          <h2 className="mt-2 font-serif text-2xl">Homepage editor</h2>
          <p className="mt-2 max-w-2xl text-xs leading-5 text-[#786d64]">
            Update the storefront copy, key imagery and section visibility. Changes are shared with visitors after saving.
          </p>
        </div>
        <span className="border border-[#e8e2dc] px-3 py-2 text-[9px] uppercase tracking-[.12em] text-[#786d64]">Owner: Haniya</span>
      </div>

      {setupError && <p role="alert" className="mt-5 border border-[#e5c4ba] bg-[#fff7f4] p-3 text-xs leading-5 text-[#8d3f32]">{setupError}</p>}

      <form action={submit} className="mt-6">
        <div className="grid gap-6 xl:grid-cols-2">
          {fieldGroups.map((group) => (
            <fieldset key={group.title} className="min-w-0 border border-[#eee8e2] p-4 sm:p-5">
              <legend className="px-2 font-serif text-lg text-[#3d3027]">{group.title}</legend>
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

        <fieldset className="mt-6 border border-[#eee8e2] p-4 sm:p-5">
          <legend className="px-2 font-serif text-lg text-[#3d3027]">Visible homepage sections</legend>
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            {sectionNames.map(([key, label]) => (
              <label key={key} className="inline-flex items-center gap-2 text-xs text-[#594b41]">
                <input type="checkbox" name={`section.${key}`} defaultChecked={initialContent.sections[key]} className="accent-[#765746]" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        {message && <p role="status" className="mt-4 text-xs text-[#536b45]">{message}</p>}
        {error && <p role="alert" className="mt-4 text-xs text-red-700">{error}</p>}
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button type="submit" disabled={busy || Boolean(setupError)} className="inline-flex items-center gap-2 bg-[#3a3028] px-5 py-3.5 text-[9px] uppercase tracking-[.16em] text-white transition hover:bg-[#574638] disabled:cursor-not-allowed disabled:opacity-50">
            <Save size={14} /> {busy ? 'Saving…' : 'Save homepage'}
          </button>
          <p className="text-[10px] leading-5 text-[#8b8179]">The owner’s Google account must have the database admin role to save changes.</p>
        </div>
      </form>
    </section>
  );
}
