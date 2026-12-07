'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ImagePlus, Star } from 'lucide-react';
import { REVIEW_IMAGE_BUCKET, type CustomerImageReview } from '@/lib/review-shared';
import { createClient } from '@/lib/supabase/client';

const imageTypes: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
} as const;
const maxImageBytes = 5 * 1024 * 1024;

export default function CustomerPhotoReviews({
  productId,
  productSlug,
  reviews,
  enabled,
}: {
  productId: string;
  productSlug: string;
  reviews: CustomerImageReview[];
  enabled: boolean;
}) {
  const [userId, setUserId] = useState('');
  const [checkingAuth, setCheckingAuth] = useState(enabled);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [rating, setRating] = useState(5);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data, error: authError }) => {
      if (authError) throw authError;
      if (!active) return;
      const currentUserId = data.user?.id ?? '';
      setUserId(currentUserId);
      if (currentUserId) {
        const { data: existing, error: reviewError } = await supabase.from('reviews')
          .select('id')
          .eq('product_id', productId)
          .eq('user_id', currentUserId)
          .maybeSingle();
        if (reviewError) throw reviewError;
        if (active) setHasSubmitted(Boolean(existing));
      }
    }).catch((authError: unknown) => {
      if (active) setError(authError instanceof Error ? authError.message : 'Could not check your sign-in status.');
    }).finally(() => {
      if (active) setCheckingAuth(false);
    });
    return () => { active = false; };
  }, [enabled, productId]);

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');
    const file = fileInput.current?.files?.[0];
    if (!file) {
      setError('Choose a photo to continue.');
      return;
    }
    if (!(file.type in imageTypes)) {
      setError('Choose a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > maxImageBytes) {
      setError('The image must be 5 MB or smaller.');
      return;
    }

    setBusy(true);
    const supabase = createClient();
    let uploadedPath = '';
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) throw new Error(authError.message);
      if (!authData.user || authData.user.id !== userId) throw new Error('Please sign in again before sharing a photo.');

      const extension = imageTypes[file.type];
      uploadedPath = `${productId}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from(REVIEW_IMAGE_BUCKET).upload(uploadedPath, file, {
        contentType: file.type,
        cacheControl: '3600',
        upsert: false,
      });
      if (uploadError) throw new Error(uploadError.message);

      const { error: insertError } = await supabase.from('reviews').insert({
        product_id: productId,
        user_id: authData.user.id,
        rating,
        title: null,
        body: '',
        image_path: uploadedPath,
        verified_purchase: false,
        published: false,
      });
      if (insertError) {
        const { error: cleanupError } = await supabase.storage.from(REVIEW_IMAGE_BUCKET).remove([uploadedPath]);
        if (cleanupError) console.error('Could not remove an unsubmitted review image.', cleanupError);
        throw new Error(insertError.message);
      }

      setHasSubmitted(true);
      setMessage('Thank you. Your photo is awaiting review before it appears here.');
      if (fileInput.current) fileInput.current.value = '';
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Could not submit your photo review.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="customer-photo-reviews" className="scroll-mt-24 border-t border-[#e8dfd4] bg-[#f7f2eb] px-5 py-14 sm:px-8 md:py-20">
      <div className="mx-auto max-w-[1180px]">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="section-kicker">Seen in the community</p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl">Customer photo reviews</h2>
            <p className="mt-2 max-w-xl text-xs leading-5 text-[#786c62]">Real customer photos, shared with permission. Image reviews only—no written comments.</p>
          </div>
          {reviews.length > 0 && (
            <p className="text-[9px] uppercase tracking-[.15em] text-[#8b8179]">{reviews.length} {reviews.length === 1 ? 'photo' : 'photos'}</p>
          )}
        </div>

        {reviews.length > 0 ? (
          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {reviews.map((review) => (
              <figure key={review.id} className="group relative aspect-[.82] overflow-hidden bg-[#e8dfd4]">
                <img src={review.imageUrl} alt={`Customer photo review for ${productSlug.replace(/-/g, ' ')}`} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
                <figcaption className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-[#211a16]/75 to-transparent px-3 pb-3 pt-8 text-white">
                  <span className="text-[9px] uppercase tracking-[.13em]">Photo review</span>
                  <span aria-label={`${review.rating} out of 5 stars`} className="inline-flex items-center gap-1 text-[10px]">
                    <Star size={11} fill="currentColor" /> {review.rating}/5
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="mt-7 border border-dashed border-[#d8cbbd] px-5 py-8 text-center">
            <ImagePlus className="mx-auto text-[#a88b75]" size={22} strokeWidth={1.4} />
            <p className="mt-3 font-serif text-xl text-[#45382e]">No customer photos yet</p>
            <p className="mt-1 text-xs text-[#786c62]">{enabled ? 'Share a look you love and help others picture this piece.' : 'Customer photo reviews will show here when sign-in and image storage are configured.'}</p>
          </div>
        )}

        {enabled && (
          <div className="mt-7 border border-[#e5dbd2] bg-[#fbf8f3] p-5 sm:p-6">
            <h3 className="font-serif text-xl">Share your look</h3>
            <p className="mt-1 text-[10px] leading-5 text-[#786c62]">Choose one photo and a star rating. Your photo stays private until approved by the store.</p>
            {checkingAuth ? (
              <p className="mt-4 text-xs text-[#786c62]">Checking sign-in…</p>
            ) : hasSubmitted ? (
              <p role="status" className="mt-4 text-xs text-[#536b45]">{message || 'You have already shared a photo for this piece. It will appear after review.'}</p>
            ) : !userId ? (
              <Link href={`/login?next=${encodeURIComponent(`/products/${productSlug}`)}`} className="button-primary mt-4">
                Sign in to share a photo
              </Link>
            ) : (
              <form onSubmit={submitReview} className="mt-5 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
                <div>
                  <label htmlFor={`review-image-${productId}`} className="block text-[9px] uppercase tracking-[.13em] text-[#786d64]">Customer photo (JPG, PNG or WebP, max 5 MB)</label>
                  <input ref={fileInput} id={`review-image-${productId}`} type="file" accept="image/jpeg,image/png,image/webp" required className="mt-2 block w-full text-xs text-[#786c62] file:mr-3 file:border-0 file:bg-[#eee3d7] file:px-3 file:py-2 file:text-[9px] file:uppercase file:tracking-[.1em] file:text-[#594a40]" />
                  <div className="mt-4">
                    <p className="mb-2 text-[9px] uppercase tracking-[.13em] text-[#786d64]">Your rating</p>
                    <div className="flex gap-1" role="group" aria-label="Choose a star rating">
                      {[1, 2, 3, 4, 5].map((value) => (
                        <button key={value} type="button" onClick={() => setRating(value)} aria-label={`${value} star${value === 1 ? '' : 's'}`} aria-pressed={rating === value} className="p-1 text-[#a26754]">
                          <Star size={18} fill={value <= rating ? 'currentColor' : 'none'} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <label className="mt-4 flex items-start gap-2 text-[10px] leading-5 text-[#786c62]">
                    <input type="checkbox" required className="mt-1 accent-[#765746]" />
                    I have permission to share this photo publicly if the store approves it.
                  </label>
                </div>
                <button type="submit" disabled={busy} className="bg-[#3a3028] px-5 py-3.5 text-[9px] uppercase tracking-[.15em] text-white disabled:opacity-50">
                  {busy ? 'Submitting…' : 'Submit photo'}
                </button>
              </form>
            )}
            {message && !hasSubmitted && <p role="status" className="mt-3 text-xs text-[#536b45]">{message}</p>}
            {error && <p role="alert" className="mt-3 text-xs text-red-700">{error}</p>}
          </div>
        )}
      </div>
    </section>
  );
}
