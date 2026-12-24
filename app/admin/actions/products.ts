'use server';

import { safeAction } from '@/lib/action-result';
import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireAdmin } from '@/lib/admin-auth';
import { createClient } from '@/lib/supabase/server';
import { PRODUCT_KIND_VALUES, normaliseSizes, type ProductKind } from '@/lib/products';

const productImageBucket = 'product-images';
const maxImageSize = 5 * 1024 * 1024;
const imageTypes = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as const;
type Supabase = Awaited<ReturnType<typeof createClient>>;

const imageUrl = z.string().trim().max(2048).refine(
  (value) => !value || (value.startsWith('/') && !value.startsWith('//')) || value.startsWith('https://'),
  'Use an uploaded photo, a local image path or a secure HTTPS URL.',
);

const productSchema = z.object({
  name: z.string().trim().min(2, 'Name needs at least 2 characters.').max(120),
  slug: z.string().trim().min(2).max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Store link may use lowercase letters, numbers and dashes only.'),
  description: z.string().max(3000).default(''),
  price: z.coerce.number().positive('Enter a price above zero.').max(1000000),
  compareAt: z.coerce.number().positive().max(1000000).optional(),
  category: z.string().trim().min(2, 'Choose a category.').max(60),
  kind: z.enum(PRODUCT_KIND_VALUES).optional(),
  sizes: z.array(z.string().max(12)).max(12).optional(),
  color: z.string().trim().max(80),
  pattern: z.string().trim().max(80),
  fabric: z.string().trim().max(160),
  wearInstructions: z.string().trim().max(1500),
  careInstructions: z.string().trim().max(1500),
  imageUrl,
  tags: z.array(z.string().trim().min(1).max(40)).max(12),
  gallery: z.array(imageUrl).max(8).optional(),
  bundleIds: z.array(z.string().uuid()).max(12).optional(),
  inStock: z.boolean().optional(),
  featured: z.boolean().optional(),
}).superRefine((product, context) => {
  if (product.compareAt !== undefined && product.compareAt <= product.price) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['compareAt'], message: 'The “was” price must be higher than the selling price.' });
  }
});
type ProductInput = z.infer<typeof productSchema>;

function parseProductForm(formData: FormData): ProductInput {
  const has = (key: string) => formData.has(key);
  const parsed = productSchema.safeParse({
    name: formData.get('name'),
    slug: formData.get('slug'),
    description: formData.get('description') || '',
    price: formData.get('price'),
    compareAt: formData.get('compareAt') || undefined,
    category: formData.get('category') || '',
    kind: formData.get('kind') || undefined,
    color: formData.get('color') || '',
    pattern: formData.get('pattern') || '',
    fabric: formData.get('fabric') || '',
    wearInstructions: formData.get('wearInstructions') || '',
    careInstructions: formData.get('careInstructions') || '',
    imageUrl: formData.get('imageUrl') || '',
    tags: String(formData.get('tags') || '').split(',').map((tag) => tag.trim()).filter(Boolean),
    gallery: has('galleryKeep') ? JSON.parse(String(formData.get('galleryKeep') || '[]')) : undefined,
    bundleIds: has('bundleIds') ? JSON.parse(String(formData.get('bundleIds') || '[]')) : undefined,
    inStock: has('inStockField') ? formData.get('inStock') === 'on' : undefined,
    featured: has('featuredField') ? formData.get('featured') === 'on' : undefined,
    sizes: has('sizes') ? normaliseSizes(String(formData.get('sizes') || '')) : undefined,
  });
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? 'Invalid product details.');
  return parsed.data;
}

function validFile(value: FormDataEntryValue | null): value is File {
  if (!(value instanceof File) || value.size === 0) return false;
  if (!Object.prototype.hasOwnProperty.call(imageTypes, value.type) || value.size > maxImageSize) {
    throw new Error('Photos must be JPEG, PNG or WebP and up to 5 MB each.');
  }
  return true;
}

async function uploadImage(supabase: Supabase, userId: string, file: File) {
  const bytes = Buffer.from(await file.arrayBuffer());
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng = bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'));
  const isWebp = bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  if (!isJpeg && !isPng && !isWebp) throw new Error(`“${file.name}” is not a valid JPEG, PNG or WebP image.`);
  const storagePath = `${userId}/${randomUUID()}.${imageTypes[file.type as keyof typeof imageTypes]}`;
  const { error } = await supabase.storage.from(productImageBucket).upload(storagePath, bytes, {
    cacheControl: '31536000', contentType: file.type, upsert: false,
  });
  if (error) throw new Error(`Could not upload photo: ${error.message}`);
  return supabase.storage.from(productImageBucket).getPublicUrl(storagePath).data.publicUrl;
}

async function resolveImages(supabase: Supabase, userId: string, formData: FormData, product: ProductInput, existingMain = '') {
  const mainFile = formData.get('imageFile');
  const main = validFile(mainFile) ? await uploadImage(supabase, userId, mainFile) : (product.imageUrl || existingMain);
  let gallery = product.gallery;
  const extra = formData.getAll('galleryFiles').filter(validFile);
  if (extra.length) {
    const uploaded = await Promise.all(extra.map((file) => uploadImage(supabase, userId, file)));
    gallery = [...(gallery ?? []), ...uploaded].slice(0, 8);
  }
  return { main, gallery };
}

async function getCategoryId(supabase: Supabase, categoryName: string) {
  const slug = categoryName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!slug) throw new Error('Category name must contain letters or numbers.');
  const { data: existing } = await supabase.from('categories').select('id').eq('slug', slug).maybeSingle();
  if (existing) return existing.id as string;
  const { data, error } = await supabase.from('categories').insert({ name: categoryName, slug }).select('id').single();
  if (error) throw new Error(error.message);
  return data.id as string;
}

function inferKind(category: string): ProductKind {
  const c = category.toLowerCase();
  if (c.includes('hamper') || c.includes('gift')) return 'hamper';
  if (c.includes('accessor')) return 'accessory';
  if (c.includes('hijab') || c.includes('scarf') || c.includes('stole')) return 'hijab';
  return 'abaya';
}

function columns(product: ProductInput, categoryId: string, main: string, gallery?: string[]) {
  return {
    name: product.name,
    slug: product.slug,
    description: product.description,
    price_paise: Math.round(product.price * 100),
    compare_at_paise: product.compareAt ? Math.round(product.compareAt * 100) : null,
    category_id: categoryId,
    color: product.color,
    pattern: product.pattern,
    fabric: product.fabric,
    wear_instructions: product.wearInstructions,
    care_instructions: product.careInstructions,
    image_url: main,
    tags: product.tags,
    ...(product.kind ? { kind: product.kind } : {}),
    ...(gallery ? { gallery } : {}),
    ...(product.bundleIds ? { bundle_product_ids: product.kind === 'hamper' ? product.bundleIds : [] } : {}),
    ...(product.inStock !== undefined ? { in_stock: product.inStock } : {}),
    ...(product.featured !== undefined ? { featured: product.featured } : {}),
    // Hampers are sold as one set, so they never carry sizes.
    ...(product.sizes !== undefined ? { sizes: product.kind === 'hamper' ? [] : product.sizes } : {}),
  };
}

function friendly(message: string) {
  if (/products_slug_key|duplicate key/i.test(message)) return 'Another product already uses this store link. Change the link and try again.';
  if (/products_kind_check/i.test(message)) return 'Your database does not know the “Abaya” type yet. Open the dashboard Home tab, copy the one-time database update and run it in Supabase.';
  if (/column .*(kind|gallery|bundle_product_ids|in_stock|sizes)/i.test(message)) return 'Your database is missing the latest update. Open the dashboard Home tab, copy the one-time database update and run it in Supabase.';
  return message;
}

function revalidateCatalogue(slug?: string, previousSlug?: string) {
  revalidatePath('/', 'layout');
  if (previousSlug) revalidatePath(`/products/${previousSlug}`);
  if (slug) revalidatePath(`/products/${slug}`);
}

function missingForPublish(p: { name?: string; image_url?: string; description?: string; fabric?: string; kind?: string; price_paise?: number }) {
  const missing: string[] = [];
  if (!p.name?.trim()) missing.push('a name');
  if (!p.price_paise || p.price_paise < 100) missing.push('a price of at least ₹1');
  if (!p.image_url?.trim()) missing.push('a photo');
  if (!p.description?.trim()) missing.push('a description');
  if ((p.kind === 'abaya' || p.kind === 'hijab') && !p.fabric?.trim()) missing.push('the fabric');
  return missing;
}

async function createProductImpl(formData: FormData): Promise<string> {
  const product = parseProductForm(formData);
  if (!product.kind && formData.has('kind') === false) product.kind = inferKind(product.category);
  const { supabase, user } = await requireAdmin();
  const { main, gallery } = await resolveImages(supabase, user.id, formData, product);
  const categoryId = await getCategoryId(supabase, product.category);
  const row = columns(product, categoryId, main, gallery);
  const publish = formData.get('publish') === 'on';
  if (publish) {
    const missing = missingForPublish({ ...row, kind: product.kind });
    if (missing.length) throw new Error(`Add ${missing.join(', ')} before publishing — or save as a draft.`);
  }
  let { data, error } = await supabase.from('products').insert({ ...row, active: publish }).select('id').single();
  if (error && /column .*sizes/i.test(error.message)) {
    // Database is one update behind: save everything except sizes.
    const { sizes: _s, ...withoutSizes } = row as Record<string, unknown>;
    ({ data, error } = await supabase.from('products').insert({ ...withoutSizes, active: publish }).select('id').single());
  }
  if (error && /column/i.test(error.message)) {
    // Older schema: save the core fields so the owner is never blocked.
    const { kind: _k, gallery: _g, bundle_product_ids: _b, in_stock: _i, sizes: _s2, ...legacy } = row as Record<string, unknown>;
    ({ data, error } = await supabase.from('products').insert({ ...legacy, active: publish }).select('id').single());
  }
  if (error || !data) throw new Error(friendly(error?.message ?? 'Could not save the product.'));
  revalidateCatalogue(product.slug);
  return data.id;
}

async function updateProductImpl(formData: FormData) {
  const product = parseProductForm(formData);
  const id = z.string().uuid().safeParse(String(formData.get('id') ?? ''));
  if (!id.success) throw new Error('A valid product ID is required.');
  const { supabase, user } = await requireAdmin();
  const { data: existing, error: lookupError } = await supabase.from('products')
    .select('slug,active,image_url').eq('id', id.data).single();
  if (lookupError) throw new Error(lookupError.message);
  const { main, gallery } = await resolveImages(supabase, user.id, formData, product, existing.image_url);
  const categoryId = await getCategoryId(supabase, product.category);
  const row = columns(product, categoryId, main, gallery);
  if (existing.active) {
    const missing = missingForPublish({ ...row, kind: product.kind });
    if (missing.length) throw new Error(`This item is live. Add ${missing.join(', ')} before saving.`);
  }
  let { error } = await supabase.from('products').update(row).eq('id', id.data);
  if (error && /column .*sizes/i.test(error.message)) {
    // Database is one update behind: save everything except sizes.
    const { sizes: _s, ...withoutSizes } = row as Record<string, unknown>;
    ({ error } = await supabase.from('products').update(withoutSizes).eq('id', id.data));
  }
  if (error) throw new Error(friendly(error.message));
  revalidateCatalogue(product.slug, existing.slug);
}

async function toggleProductPublishedImpl(idValue: string, active: boolean) {
  const id = z.string().uuid().safeParse(idValue);
  if (!id.success) throw new Error('A valid product ID is required.');
  const { supabase } = await requireAdmin();
  if (active) {
    const { data: product, error } = await supabase.from('products').select('*').eq('id', id.data).single();
    if (error) throw new Error(error.message);
    const missing = missingForPublish(product);
    if (missing.length) throw new Error(`Add ${missing.join(', ')} before publishing.`);
  }
  const { error } = await supabase.from('products').update({ active }).eq('id', id.data);
  if (error) throw new Error(error.message);
  revalidateCatalogue();
}

async function setProductStockImpl(idValue: string, inStock: boolean) {
  const id = z.string().uuid().parse(idValue);
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from('products').update({ in_stock: inStock }).eq('id', id);
  if (error) throw new Error(friendly(error.message));
  revalidateCatalogue();
}

async function deleteProductImpl(idValue: string) {
  const id = z.string().uuid().parse(idValue);
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) {
    if (/foreign key|violates/i.test(error.message)) {
      await supabase.from('products').update({ active: false }).eq('id', id);
      throw new Error('This product is part of past orders, so it was taken off the store instead of being deleted.');
    }
    throw new Error(error.message);
  }
  revalidateCatalogue();
}

export async function signOutAdmin() {
  const { DEMO_COOKIE } = await import('@/lib/demo');
  (await cookies()).delete(DEMO_COOKIE);
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/');
}

export async function createProduct(...args: Parameters<typeof createProductImpl>) {
  return safeAction(() => createProductImpl(...args));
}

export async function updateProduct(...args: Parameters<typeof updateProductImpl>) {
  return safeAction(() => updateProductImpl(...args));
}

export async function toggleProductPublished(...args: Parameters<typeof toggleProductPublishedImpl>) {
  return safeAction(() => toggleProductPublishedImpl(...args));
}

export async function setProductStock(...args: Parameters<typeof setProductStockImpl>) {
  return safeAction(() => setProductStockImpl(...args));
}

export async function deleteProduct(...args: Parameters<typeof deleteProductImpl>) {
  return safeAction(() => deleteProductImpl(...args));
}
