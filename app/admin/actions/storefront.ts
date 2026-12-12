'use server';

import { safeAction } from '@/lib/action-result';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin-auth';
import { storefrontContentSchema } from '@/lib/storefront-content';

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
