import { z } from 'zod';
import type { Product } from './products';
import { createClient } from './supabase/server';

const productRowSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  description: z.string().default(''),
  price_paise: z.number().int().nonnegative(),
  compare_at_paise: z.number().int().nonnegative().nullable().optional(),
  color: z.string().default(''),
  pattern: z.string().default('Solid'),
  fabric: z.string().default(''),
  wear_instructions: z.string().default(''),
  care_instructions: z.string().default(''),
  image_url: z.string().default(''),
  tags: z.array(z.string()).default([]),
  featured: z.boolean().default(false),
  categories: z.union([
    z.object({ name: z.string() }),
    z.array(z.object({ name: z.string() })),
  ]).nullable().optional(),
});

export async function getPublishedProducts(): Promise<Product[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url && !key) return [];
  if (!url || !key) throw new Error('Both Supabase URL and anonymous key are required.');

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('products')
    .select('id,slug,name,description,price_paise,compare_at_paise,color,pattern,fabric,wear_instructions,care_instructions,image_url,tags,featured,categories(name)')
    .eq('active', true)
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load the published product catalogue: ${error.message}`);

  const parsed = z.array(productRowSchema).safeParse(data ?? []);
  if (!parsed.success) {
    throw new Error(`The published product catalogue contains invalid data: ${parsed.error.issues[0]?.message ?? 'unknown product error'}`);
  }

  return parsed.data.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: (Array.isArray(row.categories) ? row.categories[0]?.name : row.categories?.name) ?? 'Uncategorized',
    price: row.price_paise / 100,
    ...(row.compare_at_paise ? { compareAt: row.compare_at_paise / 100 } : {}),
    description: row.description,
    color: row.color,
    pattern: row.pattern,
    fabric: row.fabric,
    wearInstructions: row.wear_instructions,
    careInstructions: row.care_instructions,
    tags: row.tags,
    ...(row.featured ? { badge: 'Featured' } : {}),
    image: row.image_url || '/images/pexels-beige-hijab.jpg',
    inStock: true,
  }));
}
