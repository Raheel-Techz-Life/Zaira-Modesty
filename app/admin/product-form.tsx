'use client';

import { useEffect, useState, type ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createProduct, updateProduct } from './actions/products';

type EditableProduct = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price_paise: number;
  compare_at_paise?: number | null;
  category: string;
  color: string;
  pattern: string;
  fabric: string;
  wear_instructions: string;
  care_instructions: string;
  image_url: string;
  tags: string[];
};

const fieldClass = 'mt-2 block w-full border border-[#ded5cd] bg-white p-3 text-sm normal-case tracking-normal outline-none focus:border-[#9a6554]';

function makeSlug(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 140).replace(/-$/g, '');
}

export default function ProductForm({ product }: { product?: EditableProduct }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [slug, setSlug] = useState(product?.slug ?? '');
  const [slugEdited, setSlugEdited] = useState(Boolean(product));
  const [imagePreview, setImagePreview] = useState(product?.image_url ?? '');
  const [imageName, setImageName] = useState('');

  useEffect(() => {
    if (!imagePreview.startsWith('blob:')) return;
    return () => URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  useEffect(() => {
    setImagePreview(product?.image_url ?? '');
  }, [product?.image_url]);

  useEffect(() => {
    setSlug(product?.slug ?? '');
    setSlugEdited(Boolean(product));
  }, [product?.id, product?.slug]);

  function updateName(event: ChangeEvent<HTMLInputElement>) {
    if (!product && !slugEdited) setSlug(makeSlug(event.currentTarget.value));
  }

  function toggleForm() {
    if (open) {
      setError('');
      setSlug(product?.slug ?? '');
      setSlugEdited(Boolean(product));
      setImageName('');
      setImagePreview(product?.image_url ?? '');
    }
    setOpen(!open);
  }

  function chooseImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      event.target.value = '';
      setError('Choose a JPEG, PNG, or WebP image up to 5 MB.');
      return;
    }
    setError('');
    setImageName(file.name);
    setImagePreview(URL.createObjectURL(file));
  }

  async function submit(formData: FormData) {
    setBusy(true);
    setError('');
    try {
      if (product) await updateProduct(formData);
      else await createProduct(formData);
      setOpen(false);
      setImageName('');
      setImagePreview(product?.image_url ?? '');
      setSlug(product?.slug ?? '');
      setSlugEdited(Boolean(product));
      router.refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save product.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button type="button" aria-expanded={open} onClick={toggleForm} className="bg-[#302823] px-5 py-3 text-[10px] uppercase tracking-[.15em] text-white">
        {open ? 'Cancel' : product ? 'Edit item' : '+ Add item or gift set'}
      </button>
      {open && (
        <form action={submit} className="mt-5 space-y-6 border border-[#e8e2dc] bg-white p-5 sm:p-6">
          {product && <input type="hidden" name="id" value={product.id} />}
          <section aria-labelledby={`basics-${product?.id ?? 'new'}`} className="space-y-4">
            <div>
              <p className="text-[9px] uppercase tracking-[.18em] text-[#a26754]">Step 1 of 3</p>
              <h3 id={`basics-${product?.id ?? 'new'}`} className="mt-1 font-serif text-xl">Item basics</h3>
              <p className="mt-1 text-[11px] leading-5 text-[#8b8179]">Start with what it is, where it belongs, and how much it costs.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="admin-label">Item name<input required name="name" maxLength={120} defaultValue={product?.name} onChange={updateName} placeholder="Everyday Chiffon or Gift Set" className={fieldClass} /></label>
              <label className="admin-label">Price (₹)<input required name="price" type="number" min="1" step="0.01" defaultValue={product ? (product.price_paise / 100).toFixed(2) : ''} placeholder="499" className={fieldClass} /></label>
              <label className="admin-label">Collection / category<input required name="category" list={`category-options-${product?.id ?? 'new'}`} maxLength={60} defaultValue={product?.category} placeholder="Chiffon, Accessories, Gift Hampers..." className={fieldClass} /><datalist id={`category-options-${product?.id ?? 'new'}`}><option value="Chiffon" /><option value="Modal" /><option value="Satin" /><option value="Cotton" /><option value="Pashmina" /><option value="Accessories" /><option value="Gift Hampers" /></datalist><span className="mt-1 block text-[10px] normal-case tracking-normal text-[#8b8179]">Choose a suggestion or type a new collection name.</span></label>
              <label className="admin-label">Sale reference price (₹, optional)<input name="compareAt" type="number" min="0.01" step="0.01" defaultValue={product?.compare_at_paise ? (product.compare_at_paise / 100).toFixed(2) : ''} placeholder="Original price before offer" className={fieldClass} /><span className="mt-1 block text-[10px] normal-case tracking-normal text-[#8b8179]">Leave blank if you are not showing a sale.</span></label>
              <div className="sm:col-span-2">
                <label className="admin-label">Store link<input required name="slug" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={slug} onChange={(event) => { setSlug(event.currentTarget.value); setSlugEdited(true); }} placeholder="Auto-fills from item name" className={fieldClass} /></label>
                <span className="mt-1 block text-[10px] normal-case tracking-normal text-[#8b8179]">This becomes the item's web address. It fills in automatically; change it only if needed.</span>
              </div>
            </div>
          </section>

          <section aria-labelledby={`photo-${product?.id ?? 'new'}`} className="space-y-4 border-t border-[#eee8e2] pt-5">
            <div>
              <p className="text-[9px] uppercase tracking-[.18em] text-[#a26754]">Step 2 of 3</p>
              <h3 id={`photo-${product?.id ?? 'new'}`} className="mt-1 font-serif text-xl">Photo and description</h3>
              <p className="mt-1 text-[11px] leading-5 text-[#8b8179]">A clear photo is needed before publishing. For gift sets, list everything included.</p>
            </div>
            <details className="text-[11px]"><summary className="cursor-pointer text-[#786d64]">Use an existing image URL instead</summary><label className="admin-label mt-3 block">Image path or HTTPS URL<input name="imageUrl" maxLength={2048} defaultValue={product?.image_url} placeholder="/images/your-product.jpg" className={fieldClass} /></label></details>
            <div>
              <label className="admin-label block">Product photo <span className="normal-case tracking-normal">(JPEG, PNG or WebP; up to 5 MB)</span><input name="imageFile" type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseImage} className={`${fieldClass} file:mr-3 file:border-0 file:bg-[#eee5da] file:px-3 file:py-2`} /></label>
              <p className="mt-2 text-[10px] text-[#8b8179]">
                {imageName ? `Selected: ${imageName}` : imagePreview ? 'Choose a new photo to replace the current one.' : 'Choose a photo from your device gallery.'}
                The photo will be uploaded to the store image library.
              </p>
              {imagePreview && <img src={imagePreview} alt="Product image preview" className="mt-3 h-32 w-28 border border-[#e8e2dc] object-cover" />}
            </div>
            <label className="admin-label block">Description / what's included<textarea name="description" rows={3} maxLength={3000} defaultValue={product?.description} placeholder="Describe the item. For a combo or hamper, list every included piece and packaging." className={fieldClass} /></label>
          </section>

          <section aria-labelledby={`details-${product?.id ?? 'new'}`} className="space-y-4 border-t border-[#eee8e2] pt-5">
            <div>
              <p className="text-[9px] uppercase tracking-[.18em] text-[#a26754]">Step 3 of 3</p>
              <h3 id={`details-${product?.id ?? 'new'}`} className="mt-1 font-serif text-xl">Details shoppers need</h3>
              <p className="mt-1 text-[11px] leading-5 text-[#8b8179]">You can save a draft with the basics now. Complete accurate material, styling and care details before publishing.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="admin-label">Colour<input name="color" maxLength={80} defaultValue={product?.color} placeholder="Soft Taupe" className={fieldClass} /></label>
              <label className="admin-label">Pattern<input name="pattern" maxLength={80} defaultValue={product?.pattern} placeholder="Solid, floral, stripe..." className={fieldClass} /></label>
              <label className="admin-label sm:col-span-2">Fabric / material<input name="fabric" maxLength={160} defaultValue={product?.fabric} placeholder="Fabric blend or accessory materials — confirm details" className={fieldClass} /></label>
              <label className="admin-label sm:col-span-2">How to wear / use<textarea name="wearInstructions" rows={3} maxLength={1500} defaultValue={product?.wear_instructions} placeholder="Give customers simple, accurate styling or use guidance." className={fieldClass} /></label>
              <label className="admin-label sm:col-span-2">Washing and care<textarea name="careInstructions" rows={3} maxLength={1500} defaultValue={product?.care_instructions} placeholder="Use the actual care-label instructions for this fabric." className={fieldClass} /></label>
              <label className="admin-label sm:col-span-2">Search tags <span className="normal-case tracking-normal">(comma-separated, optional)</span><input name="tags" defaultValue={product?.tags.join(', ')} placeholder="everyday, neutral, lightweight" className={fieldClass} /></label>
            </div>
          </section>
          {error && <p role="alert" className="border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-800">{error}</p>}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eee8e2] pt-5">
            <p className="max-w-md text-[10px] leading-5 text-[#8b8179]">
              {product ? 'Save your changes here. Use Publish on the item card when it is ready for customers.' : 'New items stay as drafts. Add a photo and customer details before publishing.'}
            </p>
            <button type="submit" disabled={busy} className="bg-[#302823] px-5 py-3 text-[10px] uppercase tracking-[.15em] text-white disabled:opacity-50">
              {busy ? 'Saving…' : product ? 'Save changes' : 'Save item as draft'}
          </button>
          </div>
        </form>
      )}
    </div>
  );
}
