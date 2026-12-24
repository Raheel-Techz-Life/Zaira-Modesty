import { z } from 'zod';

const imageSource = z.string().trim().max(2048).refine(
  (value) => (value.startsWith('/') && !value.startsWith('//')) || value.startsWith('https://'),
  'Use a local image path or a secure HTTPS image URL.',
);

export const storefrontContentSchema = z.object({
  announcement: z.string().trim().min(1).max(180),
  heroEyebrow: z.string().trim().min(1).max(100),
  heroTitle: z.string().trim().min(1).max(80),
  heroAccent: z.string().trim().min(1).max(80),
  heroBody: z.string().trim().min(1).max(300),
  heroCta: z.string().trim().min(1).max(80),
  collectionKicker: z.string().trim().min(1).max(80),
  collectionHeading: z.string().trim().min(1).max(100),
  collectionIntro: z.string().trim().min(1).max(200),
  styleHeading: z.string().trim().min(1).max(160),
  styleBody: z.string().trim().min(1).max(400),
  storyKicker: z.string().trim().min(1).max(80),
  storyHeading: z.string().trim().min(1).max(120),
  storyBody: z.string().trim().min(1).max(500),
  storySecondBody: z.string().trim().min(1).max(300),
  storyImage: imageSource,
  heroImage: imageSource,
  careKicker: z.string().trim().min(1).max(80),
  careHeading: z.string().trim().min(1).max(100),
  careIntro: z.string().trim().min(1).max(250),
  faqKicker: z.string().trim().min(1).max(80),
  faqHeading: z.string().trim().min(1).max(100),
  faqIntro: z.string().trim().min(1).max(250),
  footerTagline: z.string().trim().min(1).max(240),
  instagramUrl: z.string().trim().max(2048).refine(
    (value) => !value || (value.startsWith('https://') && z.string().url().safeParse(value).success),
    'Use a valid HTTPS link.',
  ),
  // Business details used by the contact and policy pages (Razorpay checks these before activating payments).
  legalName: z.string().trim().max(120),
  contactEmail: z.string().trim().max(160).refine((v) => !v || z.string().email().safeParse(v).success, 'Enter a valid contact email.'),
  contactPhone: z.string().trim().max(20).refine((v) => !v || /^\+?[0-9 ]{10,16}$/.test(v), 'Enter a valid contact phone number.'),
  businessAddress: z.string().trim().max(400),
  returnWindowDays: z.number().int().min(0).max(30),
  dispatchTime: z.string().trim().min(1).max(60),
  deliveryTime: z.string().trim().min(1).max(60),
  testimonialsKicker: z.string().trim().min(1).max(80),
  testimonialsHeading: z.string().trim().min(1).max(120),
  testimonials: z.array(z.object({
    name: z.string().trim().min(1, 'Each testimonial needs a name.').max(60),
    place: z.string().trim().max(60),
    quote: z.string().trim().min(5, 'Each testimonial needs a quote.').max(400),
    rating: z.number().int().min(1).max(5),
  })).max(12, 'Up to 12 testimonials.'),
  sections: z.object({
    testimonials: z.boolean(),
    collection: z.boolean(),
    style: z.boolean(),
    story: z.boolean(),
    care: z.boolean(),
    faq: z.boolean(),
  }),
});

export type StorefrontContent = z.infer<typeof storefrontContentSchema>;

export const defaultStorefrontContent: StorefrontContent = {
  announcement: 'New abayas in lengths 52–60 · Delivered across India',
  heroEyebrow: 'Abayas for every day & every occasion',
  heroTitle: 'Grace,',
  heroAccent: 'in every layer.',
  heroBody: 'Flowing abayas in considered fabrics and timeless cuts — made to move with your day, from morning errands to Eid evenings.',
  heroCta: 'Shop abayas',
  collectionKicker: 'The Zaira edit',
  collectionHeading: 'Find your silhouette.',
  collectionIntro: 'Everyday essentials, open and closed cuts, and pieces for the days that matter.',
  styleHeading: 'A good abaya fits your life, not the other way around.',
  styleBody: 'Long days, school runs, family dinners. Choose a fabric that breathes, a length that sits just right, and a cut that feels like you.',
  storyKicker: 'A note from Haniya',
  storyHeading: 'Modesty is personal. So is your style.',
  storyBody: 'Zaira began with a simple wish: abayas that feel as good as they look. Each piece is chosen for its fabric, its fall and its finish — so getting dressed feels effortless, elegant and entirely yours.',
  storySecondBody: 'However you wear it, we hope each abaya helps you feel at home in your own style.',
  storyImage: '/images/abaya-mocha.svg',
  heroImage: '/images/abaya-onyx.svg',
  careKicker: 'A little care goes a long way',
  careHeading: 'Keep your abayas beautiful.',
  careIntro: 'A few gentle habits keep the drape soft, the colour deep and the fabric ready for tomorrow.',
  faqKicker: 'A few helpful things',
  faqHeading: 'Questions, answered.',
  faqIntro: 'Still deciding? Here are a few notes to help you find your Zaira abaya.',
  footerTagline: 'Elegant abayas for all your everyday moments. Wear what feels like you.',
  instagramUrl: 'https://www.instagram.com/zaira_modesty_/',
  legalName: '',
  contactEmail: '',
  contactPhone: '',
  businessAddress: '',
  returnWindowDays: 7,
  dispatchTime: '1–3 business days',
  deliveryTime: '3–7 business days',
  testimonialsKicker: 'Kind words',
  testimonialsHeading: 'Loved by our customers.',
  // Empty on purpose: only real customer words belong here. The section hides itself until one is added.
  testimonials: [],
  sections: {
    testimonials: true,
    collection: true,
    style: true,
    story: true,
    care: true,
    faq: true,
  },
};

/**
 * The store started out as a hijab shop. A homepage saved back then still holds the old hijab
 * wording; any field that is exactly an old default is swapped for the new abaya default, while
 * anything the owner wrote herself is kept.
 */
const LEGACY_HIJAB_DEFAULTS: Partial<Record<keyof StorefrontContent, string>> = {
  announcement: 'Thoughtful hijabs for every day',
  heroEyebrow: 'For the way you choose to show up',
  heroTitle: 'Your day,',
  heroAccent: 'your way.',
  heroBody: 'Hijabs that feel like you. Thoughtful textures, easy-to-love colours and comfort for every version of your day.',
  heroCta: 'Find your everyday hijab',
  collectionKicker: 'The Zaira collection',
  collectionHeading: 'A little lovely, every day.',
  collectionIntro: 'Find the fabric and feeling that fit your day.',
  styleHeading: 'A good hijab fits your life, not the other way around.',
  styleBody: 'School runs, long days, last-minute plans. Choose a fabric that feels comfortable, take the time you need with your drape, and make it your own.',
  storyBody: 'Zaira is for the everyday rituals, the last-minute plans and the moments you want to feel a little more like yourself. We bring together wearable hijabs with considered colours and comforting textures — so getting dressed feels simple, and entirely yours.',
  storySecondBody: 'However you wear it, we hope each piece helps you feel at home in your own style.',
  storyImage: '/images/unsplash-brown-hijab.jpg',
  careHeading: 'Keep your favourites lovely.',
  careIntro: 'A few gentle habits can help your hijabs stay soft, fresh and ready for tomorrow.',
  faqIntro: 'Still deciding? Here are a few notes to help you find your Zaira favourite.',
  footerTagline: 'Thoughtful hijabs for all your everyday moments. Wear what feels like you.',
};

/** Fills anything a saved homepage is missing (e.g. sections added after it was saved) from the defaults. */
export function mergeStorefrontContent(stored: unknown): StorefrontContent {
  const raw = (stored && typeof stored === 'object' ? stored : {}) as Record<string, unknown>;
  const saved = Object.fromEntries(Object.entries(raw).filter(([key, value]) => (
    LEGACY_HIJAB_DEFAULTS[key as keyof StorefrontContent] !== value
  ))) as Partial<StorefrontContent>;
  const parsed = storefrontContentSchema.safeParse({
    ...defaultStorefrontContent,
    ...saved,
    sections: { ...defaultStorefrontContent.sections, ...(saved.sections ?? {}) },
  });
  return parsed.success ? parsed.data : defaultStorefrontContent;
}

export async function getStorefrontContent(): Promise<StorefrontContent> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return defaultStorefrontContent;
  const { createClient } = await import('./supabase/server');
  const supabase = await createClient();
  const { data, error } = await supabase.from('storefront_content').select('content').eq('id', 'homepage').maybeSingle();
  if (error || !data) return defaultStorefrontContent;
  return mergeStorefrontContent(data.content);
}
