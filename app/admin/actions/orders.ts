'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAdmin } from '@/lib/admin-auth';

const statusSchema = z.enum(['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled', 'refunded']);

export async function updateOrder(input: { id: string; status: string; trackingUrl?: string }) {
  const id = z.string().uuid().parse(input.id);
  const status = statusSchema.parse(input.status);
  const trackingUrl = z.string().trim().max(500).refine((v) => !v || v.startsWith('https://'), 'Tracking link must start with https://').parse(input.trackingUrl ?? '');
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from('orders').update({ status, tracking_url: trackingUrl || null }).eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/admin');
  revalidatePath('/account');
}
