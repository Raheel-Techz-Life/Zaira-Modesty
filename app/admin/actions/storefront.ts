'use server';

import { randomUUID } from 'node:crypto';
import { safeAction } from '@/lib/action-result';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin-auth';
import { defaultStorefrontContent, storefrontContentSchema } from '@/lib/storefront-content';

async function saveStorefrontContentImpl(formData: FormData) {
  const sections = {
    collection: formData.get('section.collection') === 'on',
    style: formData.get('section.style') === 'on',
    story: formData.get('section.story') === 'on',
    care: formData.get('section.care') === 'on',
    faq: formData.get('section.faq') === 'on',
    testimonials: formData.get('section.testimonials') === 'on',
  };
  let testimonials: unknown = [];
  try { testimonials = JSON.parse(String(formData.get('testimonials') ?? '[]')); } catch { throw new Error('Could not read the testimonials.'); }
  const parsed = storefrontContentSchema.safeParse({
    announcement: formData.get('announcement'),
    heroEyebrow: formData.get('heroEyebrow'),
    heroTitle: formData.get('heroTitle'),
    heroAccent: formData.get('heroAccent'),
    heroBody: formData.get('heroBody'),
    heroCta: formData.get('heroCta'),
    collectionKicker: formData.get('collectionKicker'),
    collectionHeading: formData.get('collectionHeading'),
    collectionIntro: formData.get('collectionIntro'),
    styleHeading: formData.get('styleHeading'),
    styleBody: formData.get('styleBody'),
    storyKicker: formData.get('storyKicker'),
    storyHeading: formData.get('storyHeading'),
    storyBody: formData.get('storyBody'),
    storySecondBody: formData.get('storySecondBody'),
    storyImage: formData.get('storyImage'),
    heroImage: formData.get('heroImage') || defaultStorefrontContent.heroImage,
    careKicker: formData.get('careKicker'),
    careHeading: formData.get('careHeading'),
    careIntro: formData.get('careIntro'),
    faqKicker: formData.get('faqKicker'),
    faqHeading: formData.get('faqHeading'),
    faqIntro: formData.get('faqIntro'),
    footerTagline: formData.get('footerTagline'),
    instagramUrl: formData.get('instagramUrl'),
    legalName: formData.get('legalName') ?? '',
    contactEmail: formData.get('contactEmail') ?? '',
    contactPhone: formData.get('contactPhone') ?? '',
    businessAddress: formData.get('businessAddress') ?? '',
    returnWindowDays: Number(formData.get('returnWindowDays') ?? 7),
    dispatchTime: formData.get('dispatchTime'),
    deliveryTime: formData.get('deliveryTime'),
    testimonialsKicker: formData.get('testimonialsKicker'),
    testimonialsHeading: formData.get('testimonialsHeading'),
    testimonials,
    sections,
  });

  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? 'Please check the page details.');

  const { supabase } = await requireAdmin();
  const { error } = await supabase.from('storefront_content').upsert({
    id: 'homepage',
    content: parsed.data,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'id' });
  if (error) throw new Error(error.message);

  revalidatePath('/', 'layout');
}

export async function saveStorefrontContent(...args: Parameters<typeof saveStorefrontContentImpl>) {
  return safeAction(() => saveStorefrontContentImpl(...args));
}

const IMAGE_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as const;

/** Uploads a homepage photo (hero / story) to the product photo bucket and returns its public link. */
async function uploadStorefrontImageImpl(formData: FormData): Promise<string> {
  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) throw new Error('Choose a photo to upload.');
  if (!Object.prototype.hasOwnProperty.call(IMAGE_TYPES, file.type) || file.size > 5 * 1024 * 1024) {
    throw new Error('Photos must be JPEG, PNG or WebP and up to 5 MB.');
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng = bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'));
  const isWebp = bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  if (!isJpeg && !isPng && !isWebp) throw new Error('That file is not a valid JPEG, PNG or WebP image.');
  const { supabase, user } = await requireAdmin();
  const path = `${user.id}/home-${randomUUID()}.${IMAGE_TYPES[file.type as keyof typeof IMAGE_TYPES]}`;
  const { error } = await supabase.storage.from('product-images').upload(path, bytes, { cacheControl: '31536000', contentType: file.type, upsert: false });
  if (error) throw new Error(`Could not upload the photo: ${error.message}`);
  return supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl;
}

export async function uploadStorefrontImage(...args: Parameters<typeof uploadStorefrontImageImpl>) {
  return safeAction(() => uploadStorefrontImageImpl(...args));
}
