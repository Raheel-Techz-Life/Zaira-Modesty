'use server';

import { safeAction } from '@/lib/action-result';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

async function currentUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Please sign in again.');
  return { supabase, user };
}

const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your name.').max(120),
  phone: z.string().trim().regex(/^(\+?[0-9]{10,15})?$/, 'Enter a valid 10–15 digit phone number.'),
  birthday: z.string().trim().regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Enter a valid date.')
    .refine((v) => !v || (new Date(v) < new Date() && new Date(v) > new Date('1900-01-01')), 'Enter a real birth date.'),
  gender: z.enum(['', 'female', 'male', 'other']),
});

async function updateProfileImpl(input: { fullName: string; phone: string; birthday: string; gender: string }) {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? 'Check your details.');
  const { supabase, user } = await currentUser();
  const { error } = await supabase.from('profiles')
    .update({
      full_name: parsed.data.fullName, phone: parsed.data.phone || null,
      date_of_birth: parsed.data.birthday || null, gender: parsed.data.gender || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', user.id);
  if (error) throw new Error(/column|permission/i.test(error.message)
    ? 'Profile editing needs the latest database migrations (20261212000000 and 20261213000000). Ask the store owner to run them.'
    : error.message);
  revalidatePath('/', 'layout');
}

const addressSchema = z.object({
  id: z.string().uuid().optional(),
  label: z.string().trim().min(1).max(30).default('Home'),
  recipientName: z.string().trim().min(2, 'Enter the recipient name.').max(120),
  phone: z.string().trim().regex(/^\+?[0-9]{10,15}$/, 'Enter a valid phone number.'),
  line1: z.string().trim().min(5, 'Enter the street address.').max(240),
  line2: z.string().trim().max(240).optional().default(''),
  landmark: z.string().trim().max(120).optional().default(''),
  city: z.string().trim().min(2, 'Enter the city.').max(100),
  state: z.string().trim().min(2, 'Enter the state.').max(100),
  pincode: z.string().trim().regex(/^[0-9]{6}$/, 'PIN code must be 6 digits.'),
  isDefault: z.boolean().default(false),
});
export type AddressInput = z.input<typeof addressSchema>;

async function saveAddressImpl(input: AddressInput) {
  const parsed = addressSchema.safeParse(input);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? 'Check the address.');
  const a = parsed.data;
  const { supabase, user } = await currentUser();

  const { count } = await supabase.from('addresses').select('id', { count: 'exact', head: true }).eq('user_id', user.id);
  const makeDefault = a.isDefault || !count;
  if (makeDefault) await supabase.from('addresses').update({ is_default: false }).eq('user_id', user.id);

  const row = {
    user_id: user.id,
    label: a.label,
    recipient_name: a.recipientName,
    phone: a.phone,
    line1: a.line1,
    line2: a.line2 || null,
    landmark: a.landmark || null,
    city: a.city,
    state: a.state,
    pincode: a.pincode,
    is_default: makeDefault,
  };
  const { error } = a.id
    ? await supabase.from('addresses').update(row).eq('id', a.id).eq('user_id', user.id)
    : await supabase.from('addresses').insert(row);
  if (error) throw new Error(error.message);
  revalidatePath('/account');
  revalidatePath('/checkout');
}

async function deleteAddressImpl(id: string) {
  const parsedId = z.string().uuid().parse(id);
  const { supabase, user } = await currentUser();
  const { error } = await supabase.from('addresses').delete().eq('id', parsedId).eq('user_id', user.id);
  if (error) throw new Error(error.message);
  revalidatePath('/account');
}

async function setDefaultAddressImpl(id: string) {
  const parsedId = z.string().uuid().parse(id);
  const { supabase, user } = await currentUser();
  await supabase.from('addresses').update({ is_default: false }).eq('user_id', user.id);
  const { error } = await supabase.from('addresses').update({ is_default: true }).eq('id', parsedId).eq('user_id', user.id);
  if (error) throw new Error(error.message);
  revalidatePath('/account');
}

export async function updateProfile(...args: Parameters<typeof updateProfileImpl>) {
  return safeAction(() => updateProfileImpl(...args));
}

export async function saveAddress(...args: Parameters<typeof saveAddressImpl>) {
  return safeAction(() => saveAddressImpl(...args));
}

export async function deleteAddress(...args: Parameters<typeof deleteAddressImpl>) {
  return safeAction(() => deleteAddressImpl(...args));
}

export async function setDefaultAddress(...args: Parameters<typeof setDefaultAddressImpl>) {
  return safeAction(() => setDefaultAddressImpl(...args));
}
