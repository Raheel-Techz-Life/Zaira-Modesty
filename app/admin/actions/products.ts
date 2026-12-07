'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireAdmin } from '@/lib/admin-auth';
import { createClient } from '@/lib/supabase/server';

const productImageBucket = 'product-images';
const maxImageSize = 5 * 1024 * 1024;
const imageTypes = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
} as const;

const productSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().max(3000).default(''),
  price: z.coerce.number().positive().max(1000000),
  compareAt: z.coerce.number().positive().max(1000000).optional(),
  category: z.string().trim().min(2).max(60),
  color: z.string().trim().max(80),
  pattern: z.string().trim().max(80),
  fabric: z.string().trim().max(160),
  wearInstructions: z.string().trim().max(1500),
  careInstructions: z.string().trim().max(1500),
  imageUrl: z.string().trim().max(2048).refine(
    (value) => !value
      || (value.startsWith('/') && !value.startsWith('//'))
      || value.startsWith('https://'),
    'Upload an image or use a local image path or secure HTTPS URL.',
  ),
  tags: z.array(z.string().trim().min(1).max(40)).max(12),
}).superRefine((product, context) => {
  if (product.compareAt !== undefined && product.compareAt <= product.price) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['compareAt'],
      message: 'Compare-at price must be greater than the selling price.',
    });
  }
});

function parseProductForm(formData: FormData) {
  const parsed = productSchema.safeParse({
    name: formData.get('name'),
    slug: formData.get('slug'),
    description: formData.get('description') || '',
    price: formData.get('price'),
    compareAt: formData.get('compareAt') || undefined,
    category: formData.get('category') || '',
    color: formData.get('color') || '',
    pattern: formData.get('pattern') || '',
    fabric: formData.get('fabric') || '',
    wearInstructions: formData.get('wearInstructions') || '',
    careInstructions: formData.get('careInstructions') || '',
    imageUrl: formData.get('imageUrl'),
    tags: String(formData.get('tags') || '').split(',').map((tag) => tag.trim()).filter(Boolean),
  });
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? 'Invalid product details.');
  return parsed.data;
}

function getImageFile(formData: FormData) {
  const value = formData.get('imageFile');
  if (!(value instanceof File) || value.size === 0) return null;
  if (!Object.prototype.hasOwnProperty.call(imageTypes, value.type) || value.size > maxImageSize) {
    throw new Error('Choose a JPEG, PNG, or WebP image up to 5 MB.');
  }
  return value;
}

async function readImage(file: File) {
  const bytes = Buffer.from(await file.arrayBuffer());
  const isJpeg = file.type === 'image/jpeg' && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng = file.type === 'image/png' && bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'));
  const isWebp = file.type === 'image/webp'
    && bytes.toString('ascii', 0, 4) === 'RIFF'
    && bytes.toString('ascii', 8, 12) === 'WEBP';
  if (!isJpeg && !isPng && !isWebp) throw new Error('The selected file is not a valid JPEG, PNG, or WebP image.');
  return { bytes, mimeType: file.type, extension: imageTypes[file.type as keyof typeof imageTypes] };
}

async function getRemoteImageUrl(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  imageUrl: string,
  file: File | null,
  allowEmpty = false,
) {
  if (!file) {
    if (!imageUrl && allowEmpty) return '';
    if (!imageUrl || imageUrl.startsWith('data:')) throw new Error('Choose a product photo or enter an image URL.');
    return imageUrl;
  }

  const image = await readImage(file);
  const storagePath = `${userId}/${randomUUID()}.${image.extension}`;
  const { error } = await supabase.storage.from(productImageBucket).upload(storagePath, image.bytes, {
    cacheControl: '31536000',
    contentType: image.mimeType,
    upsert: false,
  });
  if (error) throw new Error(`Could not upload product photo: ${error.message}`);
  return supabase.storage.from(productImageBucket).getPublicUrl(storagePath).data.publicUrl;
}

function revalidateCatalogue(slug?: string, previousSlug?: string) {
  revalidatePath('/admin');
  revalidatePath('/');
  revalidatePath('/collections');
  if (previousSlug) revalidatePath(`/products/${previousSlug}`);
  if (slug) revalidatePath(`/products/${slug}`);
  else revalidatePath('/products/[slug]', 'page');
}

async function getCategoryId(supabase: Awaited<ReturnType<typeof createClient>>, categoryName: string) {
  if (!categoryName) return null;
  const slug = categoryName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!slug) throw new Error('Category name must contain letters or numbers.');
  const { data, error } = await supabase.from('categories')
    .upsert({ name: categoryName, slug }, { onConflict: 'slug' })
    .select('id')
    .single();
  if (error) throw new Error(error.message);
  return data.id;
}

function productFields(product: z.infer<typeof productSchema>, categoryId: string | null) {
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
    image_url: product.imageUrl,
    tags: product.tags,
  };
}

export async function createProduct(formData: FormData): Promise<string> {
  const product = parseProductForm(formData);
  const file = getImageFile(formData);
  const { supabase, user } = await requireAdmin();
  const imageUrl = await getRemoteImageUrl(supabase, user.id, product.imageUrl, file, true);
  const categoryId = await getCategoryId(supabase, product.category);
  const { data: created, error } = await supabase.from('products').insert({
    ...productFields({ ...product, imageUrl }, categoryId),
    active: false,
  }).select('id').single();
  if (error) throw new Error(error.message);
  revalidateCatalogue(product.slug);
  return created.id;
}

export async function updateProduct(formData: FormData) {
  const product = parseProductForm(formData);
  const file = getImageFile(formData);
  const idValue = String(formData.get('id') ?? '');
  const id = z.string().uuid().safeParse(idValue);
  if (!id.success) throw new Error('A valid product ID is required.');

  const { supabase, user } = await requireAdmin();
  const { data: existing, error: lookupError } = await supabase.from('products')
    .select('slug,active,image_url')
    .eq('id', id.data)
    .single();
  if (lookupError) throw new Error(lookupError.message);
  if (existing.active && [
    product.color,
    product.pattern,
    product.fabric,
    product.wearInstructions,
    product.careInstructions,
  ].some((value) => !value.trim())) {
    throw new Error('This item is live. Complete its colour, pattern, material, styling and care details before saving.');
  }
  const currentImageUrl = product.imageUrl || existing.image_url;
  if (existing.active && !file && !currentImageUrl) {
    throw new Error('This item is live. Add a product photo before saving.');
  }
  const imageUrl = await getRemoteImageUrl(supabase, user.id, currentImageUrl, file, !existing.active);
  const categoryId = await getCategoryId(supabase, product.category);
  const { error } = await supabase.from('products').update(productFields({ ...product, imageUrl }, categoryId)).eq('id', id.data);
  if (error) throw new Error(error.message);

  revalidateCatalogue(product.slug, existing.slug);
}

export async function toggleProductPublished(idValue: string, active: boolean) {
  const id = z.string().uuid().safeParse(idValue);
  if (!id.success) throw new Error('A valid product ID is required.');
  const { supabase } = await requireAdmin();

  if (active) {
    const { data: product, error: lookupError } = await supabase.from('products')
      .select('name,color,pattern,fabric,wear_instructions,care_instructions,image_url')
      .eq('id', id.data)
      .single();
    if (lookupError) throw new Error(lookupError.message);
    const missing = [
      ['name', product.name],
      ['colour', product.color],
      ['pattern', product.pattern],
      ['material', product.fabric],
      ['styling guidance', product.wear_instructions],
      ['care instructions', product.care_instructions],
      ['a product photo', product.image_url],
    ].filter(([, value]) => typeof value !== 'string' || !value.trim()).map(([label]) => label);
    if (missing.length) throw new Error(`Add ${missing.join(', ')} before publishing.`);
  }

  const { error } = await supabase.from('products').update({ active }).eq('id', id.data);
  if (error) throw new Error(error.message);
  revalidatePath('/admin');
  revalidatePath('/');
}

export async function signOutAdmin() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
  redirect('/login');
}
