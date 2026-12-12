'use server';

import { safeAction } from '@/lib/action-result';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAdmin } from '@/lib/admin-auth';

const ruleSchema = z.object({
  pincode: z.string().trim().regex(/^([0-9]{6})?$/, 'PIN code must be 6 digits, or leave it empty.'),
  state: z.string().trim().max(100),
  city: z.string().trim().max(100),
  fee: z.coerce.number().min(0, 'Fee cannot be negative.').max(100000),
});

async function addShippingRuleImpl(input: { pincode: string; state: string; city: string; fee: number | string }) {
  const parsed = ruleSchema.safeParse(input);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? 'Check the delivery rule.');
  const r = parsed.data;
  const { supabase } = await requireAdmin();
  const { data: existing } = await supabase.from('shipping_rules').select('id,pincode,state,city').eq('active', true);
  const same = (existing ?? []).find((e) => (e.pincode?.trim() || '') === r.pincode
    && (e.state?.trim().toLowerCase() || '') === r.state.toLowerCase()
    && (e.city?.trim().toLowerCase() || '') === r.city.toLowerCase());
  const row = {
    pincode: r.pincode || null, state: r.state || null, city: r.city || null,
    shipping_fee_paise: Math.round(r.fee * 100), prepaid_available: true, cod_available: false, active: true,
  };
  const { error } = same
    ? await supabase.from('shipping_rules').update(row).eq('id', same.id)
    : await supabase.from('shipping_rules').insert(row);
  if (error) throw new Error(error.message);
  revalidatePath('/admin');
}

async function deleteShippingRuleImpl(id: string) {
  const ruleId = z.string().uuid().parse(id);
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from('shipping_rules').delete().eq('id', ruleId);
  if (error) throw new Error(error.message);
  revalidatePath('/admin');
}

export async function addShippingRule(...args: Parameters<typeof addShippingRuleImpl>) {
  return safeAction(() => addShippingRuleImpl(...args));
}

export async function deleteShippingRule(...args: Parameters<typeof deleteShippingRuleImpl>) {
  return safeAction(() => deleteShippingRuleImpl(...args));
}
