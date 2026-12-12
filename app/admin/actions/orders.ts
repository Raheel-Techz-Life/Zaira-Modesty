'use server';

import { safeAction } from '@/lib/action-result';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAdmin } from '@/lib/admin-auth';

const statusSchema = z.enum(['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled', 'refunded']);

async function updateOrderImpl(input: { id: string; status: string; trackingUrl?: string }) {
  const id = z.string().uuid().parse(input.id);
  const status = statusSchema.parse(input.status);
  // Only touch the tracking link when one is passed, so a status change never wipes it.
  const trackingUrl = input.trackingUrl === undefined ? undefined
    : z.string().trim().max(500).refine((v) => !v || v.startsWith('https://'), 'Tracking link must start with https://').parse(input.trackingUrl);
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from('orders')
    .update({ status, ...(trackingUrl !== undefined ? { tracking_url: trackingUrl || null } : {}) }).eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/admin');
  revalidatePath('/account');
}

export async function updateOrder(...args: Parameters<typeof updateOrderImpl>) {
  return safeAction(() => updateOrderImpl(...args));
}
