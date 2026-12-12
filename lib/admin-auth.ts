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
  try {
    const admin = createAdminClient();
    const { error } = await admin.from('profiles').upsert({ id: userId, role: 'admin' }, { onConflict: 'id' });
    if (error) {
      console.error('Could not grant the owner admin role.', error);
      return false;
    }
    return true;
  } catch (error) {
    console.error('Could not grant the owner admin role.', error);
    return false;
  }
}

/** Reads the profile, falling back to the original columns if the newer migrations haven't run. */
async function readProfile(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const full = await supabase.from('profiles').select('full_name,email,phone,avatar_url,role').eq('id', userId).maybeSingle<ProfileRow>();
  if (!full.error) return full.data;
  const legacy = await supabase.from('profiles').select('full_name,role').eq('id', userId).maybeSingle<ProfileRow>();
  return legacy.data ?? null;
}

export async function isCurrentUserAdmin() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return false;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;
  const { data } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  return data?.role === 'admin' || isAllowlistedAdmin(user.email);
}

/** In the owner demo, every save is refused with a friendly message instead of a login redirect. */
async function refuseIfDemo() {
  const { isDemoSession, DEMO_REFUSAL } = await import('@/lib/demo');
  if (await isDemoSession()) throw new Error(DEMO_REFUSAL);
}

export async function requireAdmin() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) redirect('/login?setup=missing');
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    await refuseIfDemo();
    redirect('/login?mode=owner&next=/admin');
  }

  let profile = await readProfile(supabase, user.id);

  if (profile?.role !== 'admin' && isAllowlistedAdmin(user.email)) {
    if (await syncOwnerRole(user.id, user.email)) {
      profile = await readProfile(supabase, user.id);
    } else {
      await refuseIfDemo();
      redirect('/login?mode=owner&error=role_sync');
    }
  }
  if (profile?.role !== 'admin') {
    await refuseIfDemo();
    redirect('/login?mode=owner&error=not_admin');
  }
  return { supabase, user, profile: profile!, viewer: viewerFrom(user, profile) };
}
