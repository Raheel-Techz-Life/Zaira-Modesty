import { cache } from 'react';
import { z } from 'zod';
import type { Product, ProductKind } from './products';
import { createClient } from './supabase/server';

export const PRODUCT_COLUMNS = 'id,slug,name,description,price_paise,compare_at_paise,color,pattern,fabric,wear_instructions,care_instructions,image_url,gallery,tags,featured,kind,bundle_product_ids,in_stock,created_at,categories(name)';
const LEGACY_COLUMNS = 'id,slug,name,description,price_paise,compare_at_paise,color,pattern,fabric,wear_instructions,care_instructions,image_url,tags,featured,created_at,categories(name)';

const productRowSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  description: z.string().nullable().default(''),
  price_paise: z.number().int().nonnegative(),
  compare_at_paise: z.number().int().nonnegative().nullable().optional(),
  color: z.string().nullable().default(''),
  pattern: z.string().nullable().default(''),
  fabric: z.string().nullable().default(''),
  wear_instructions: z.string().nullable().default(''),
  care_instructions: z.string().nullable().default(''),
  image_url: z.string().nullable().default(''),
  gallery: z.array(z.string()).nullable().optional(),
  tags: z.array(z.string()).nullable().default([]),
  featured: z.boolean().nullable().default(false),
  kind: z.enum(['hijab', 'accessory', 'hamper']).nullable().optional(),
  bundle_product_ids: z.array(z.string()).nullable().optional(),
  in_stock: z.boolean().nullable().optional(),
  created_at: z.string().optional(),
  categories: z.union([
    z.object({ name: z.string() }),
    z.array(z.object({ name: z.string() })),
  ]).nullable().optional(),
});

export type ProductRow = z.infer<typeof productRowSchema>;

function guessKind(category: string): ProductKind {
  const c = category.toLowerCase();
  if (c.includes('hamper') || c.includes('gift')) return 'hamper';
  if (c.includes('accessor') || c.includes('pin') || c.includes('cap') || c.includes('magnet')) return 'accessory';
  return 'hijab';
}

export function mapProductRow(raw: unknown): Product {
  const row = productRowSchema.parse(raw);
  const category = (Array.isArray(row.categories) ? row.categories[0]?.name : row.categories?.name) ?? 'Uncategorised';
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category,
    kind: row.kind ?? guessKind(category),
    price: row.price_paise / 100,
    ...(row.compare_at_paise ? { compareAt: row.compare_at_paise / 100 } : {}),
    description: row.description ?? '',
    color: row.color ?? '',
    pattern: row.pattern ?? '',
    fabric: row.fabric ?? '',
    wearInstructions: row.wear_instructions ?? '',
    careInstructions: row.care_instructions ?? '',
    tags: row.tags ?? [],
    ...(row.featured ? { badge: 'Featured' } : {}),
    image: row.image_url || '/images/pexels-beige-hijab.jpg',
    gallery: (row.gallery ?? []).filter(Boolean),
    bundleProductIds: row.bundle_product_ids ?? [],
    inStock: row.in_stock ?? true,
    createdAt: row.created_at,
  };
}

export function supabaseConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

/** Published catalogue. Falls back to legacy columns if the latest migration has not been applied yet. */

export const getPublishedProducts = cache(async (): Promise<Product[]> => {
  if (!supabaseConfigured()) return [];
  const supabase = await createClient();
  const first = await supabase.from('products').select(PRODUCT_COLUMNS)
    .eq('active', true).order('created_at', { ascending: false });
  let data: unknown[] | null = first.data;
  let error = first.error;
  if (error && /column|schema cache/i.test(error.message)) {
    console.warn('Run supabase/migrations/20261212000000_accounts_hampers_delivery.sql to enable hampers and galleries.');
    const legacy = await supabase.from('products').select(LEGACY_COLUMNS)
      .eq('active', true).order('created_at', { ascending: false });
    data = legacy.data;
    error = legacy.error;
  }
  if (error) {
    console.error('Could not load the published catalogue.', error);
    return [];
  }
  return (data ?? []).flatMap((row) => {
    try { return [mapProductRow(row)]; } catch (parseError) {
      console.error('Skipping invalid product row.', parseError);
      return [];
    }
  });
});
