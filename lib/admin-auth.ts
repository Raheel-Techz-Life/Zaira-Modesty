import 'server-only';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isAllowlistedAdmin, viewerFrom, type ProfileRow } from '@/lib/auth';

/**
 * Makes sure an allowlisted owner has the database `admin` role that RLS policies check.
 * Runs with the service-role key on the server only; returns false if that key is not configured.
 */
export async function syncOwnerRole(userId: string, email?: string | null) {
  if (!isAllowlistedAdmin(email) || !process.env.SUPABASE_SERVICE_ROLE_KEY) return false;
  const admin = createAdminClient();
  const { error } = await admin.from('profiles').upsert({ id: userId, role: 'admin' }, { onConflict: 'id' });
  if (error) {
    console.error('Could not grant the owner admin role.', error);
    return false;
  }
  return true;
}

export async function isCurrentUserAdmin() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return false;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;
  const { data } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  return data?.role === 'admin' || isAllowlistedAdmin(user.email);
}

export async function requireAdmin() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) redirect('/login?setup=missing');
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login?mode=owner&next=/admin');

  let { data: profile } = await supabase.from('profiles')
    .select('full_name,email,phone,avatar_url,role').eq('id', user.id).maybeSingle<ProfileRow>();

  if (profile?.role !== 'admin' && isAllowlistedAdmin(user.email)) {
    if (await syncOwnerRole(user.id, user.email)) {
      ({ data: profile } = await supabase.from('profiles')
        .select('full_name,email,phone,avatar_url,role').eq('id', user.id).maybeSingle<ProfileRow>());
    } else {
      redirect('/login?mode=owner&error=role_sync');
    }
  }
  if (profile?.role !== 'admin') redirect('/login?mode=owner&error=not_admin');
  return { supabase, user, profile: profile!, viewer: viewerFrom(user, profile) };
}
