'use client';

import { useState } from 'react';
import { Star } from 'lucide-react';
import { setCustomerReviewPublished } from './actions/reviews';

export default function CustomerReviewCard({
  id,
  productName,
  imageUrl,
  rating,
  published,
  createdAt,
}: {
  id: string;
  productName: string;
  imageUrl: string;
  rating: number;
  published: boolean;
  createdAt: string;
}) {
  const [isPublished, setIsPublished] = useState(published);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function toggle() {
    setBusy(true);
    setError('');
    try {
      await setCustomerReviewPublished(id, !isPublished);
      setIsPublished(!isPublished);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Could not update this photo review.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="flex gap-4 border border-[#eee8e2] p-3">
      <img src={imageUrl} alt={`Customer photo review for ${productName}`} className="h-28 w-24 shrink-0 object-cover" />
      <div className="flex min-w-0 flex-1 flex-col items-start">
        <p className="truncate text-xs">{productName}</p>
        <p className="mt-1 text-[9px] text-[#8b8179]">{new Date(createdAt).toLocaleDateString('en-IN')}</p>
        <span className="mt-2 inline-flex items-center gap-1 text-[10px] text-[#9a6554]" aria-label={`${rating} out of 5 stars`}>
          <Star size={12} fill="currentColor" /> {rating}/5
        </span>
        <button type="button" onClick={toggle} disabled={busy} className="mt-auto border border-[#ded5cd] px-3 py-2 text-[9px] uppercase tracking-[.1em] disabled:opacity-50">
          {busy ? 'Saving…' : isPublished ? 'Hide photo' : 'Approve photo'}
        </button>
        {error && <p role="alert" className="mt-2 text-[10px] text-red-700">{error}</p>}
      </div>
    </article>
  );
}
