import 'server-only';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isAllowlistedAdmin } from '@/lib/auth';
import { syncOwnerRole } from '@/lib/admin-auth';

export function safeNextPath(value: string | null | undefined, fallback: string) {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/login')) return fallback;
  return value;
}

/**
 * Runs after any successful Google sign-in: keeps the profile in step with the Google account
 * (name, email, photo — never the role), grants the allowlisted owner the admin role, and decides
 * where to send the user. Returns an error code when owner mode was requested by a non-owner.
 */
export async function finishSignIn(user: User, mode: 'customer' | 'owner', next: string | null | undefined) {
  const meta = user.user_metadata ?? {};
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const admin = createAdminClient();
      const { data: existing } = await admin.from('profiles').select('full_name,avatar_url').eq('id', user.id).maybeSingle();
      await admin.from('profiles').upsert({
        id: user.id,
        email: user.email,
        full_name: existing?.full_name || meta.full_name || meta.name || null,
        avatar_url: existing?.avatar_url || meta.avatar_url || meta.picture || null,
      }, { onConflict: 'id' });
    } catch (profileError) {
      console.error('Could not sync the customer profile.', profileError);
    }
  }

  const owner = isAllowlistedAdmin(user.email);
  if (owner) await syncOwnerRole(user.id, user.email);

  if (mode === 'owner') {
    if (!owner) {
      const supabase = await createClient();
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
      if (profile?.role !== 'admin') return { error: 'not_admin' as const, destination: '/login?mode=owner&error=not_admin' };
    }
    return { error: null, destination: safeNextPath(next, '/admin') };
  }
  // The owner lands on the dashboard; shoppers go back to the shop.
  return { error: null, destination: safeNextPath(next, owner ? '/admin' : '/') };
}
