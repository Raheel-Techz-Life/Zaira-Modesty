import 'server-only';
import { cache } from 'react';
import type { User } from '@supabase/supabase-js';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { supabaseConfigured } from '@/lib/catalog';

export type Viewer = {
  id: string;
  email: string;
  name: string;
  avatarUrl: string;
  phone: string;
  birthday: string;
  gender: string;
  isAdmin: boolean;
};

export type ProfileRow = {
  full_name: string | null;
  email?: string | null;
  phone?: string | null;
  avatar_url?: string | null;
  date_of_birth?: string | null;
  gender?: string | null;
  role: string;
};

export function adminEmailAllowlist() {
  return new Set(
    (process.env.ADMIN_EMAILS ?? '')
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function isAllowlistedAdmin(email?: string | null) {
  return Boolean(email && adminEmailAllowlist().has(email.trim().toLowerCase()));
}

export function viewerFrom(user: User, profile: ProfileRow | null): Viewer {
  const meta = user.user_metadata ?? {};
  return {
    id: user.id,
    email: user.email ?? profile?.email ?? '',
    name: profile?.full_name || meta.full_name || meta.name || (user.email ?? '').split('@')[0] || 'Customer',
    avatarUrl: profile?.avatar_url || meta.avatar_url || meta.picture || '',
    phone: profile?.phone || user.phone || '',
    birthday: profile?.date_of_birth ?? '',
    gender: profile?.gender ?? '',
    // The database role is what RLS checks; the allowlist is the owner's server-side source of truth.
    isAdmin: profile?.role === 'admin' || isAllowlistedAdmin(user.email),
  };
}

async function loadProfile(supabase: Awaited<ReturnType<typeof createClient>>, userId: string): Promise<ProfileRow | null> {
  const { data, error } = await supabase.from('profiles')
    .select('full_name,email,phone,avatar_url,date_of_birth,gender,role').eq('id', userId).maybeSingle();
  if (!error) return data;
  const previous = await supabase.from('profiles').select('full_name,email,phone,avatar_url,role').eq('id', userId).maybeSingle();
  if (!previous.error) return previous.data;
  // Older schema without the new profile columns.
  const legacy = await supabase.from('profiles').select('full_name,role').eq('id', userId).maybeSingle();
  return legacy.data ?? null;
}

/** The signed-in shopper or owner, or null. Cached per request. */
const VERIFIED_USER_HEADER = 'x-zm-verified-user';

/** The user the middleware already verified for this request (it strips any copy sent by the browser). */
async function verifiedUserFromMiddleware(): Promise<User | null | undefined> {
  const h = await headers();
  // No header means either signed out (middleware ran) or middleware didn't run; tell them apart by the cookie.
  const raw = h.get(VERIFIED_USER_HEADER);
  if (!raw) return h.get('cookie')?.includes('-auth-token') ? undefined : null;
  try { return JSON.parse(decodeURIComponent(raw)) as User; } catch { return undefined; }
}

export const getViewer = cache(async (): Promise<Viewer | null> => {
  if (!supabaseConfigured()) return null;
  const supabase = await createClient();
  let user = await verifiedUserFromMiddleware();
  if (user === undefined) ({ data: { user } } = await supabase.auth.getUser());
  if (!user) return null;
  return viewerFrom(user, await loadProfile(supabase, user.id));
});

export async function requireViewer(next = '/account') {
  const viewer = await getViewer();
  if (!viewer) redirect(`/login?next=${encodeURIComponent(next)}`);
  return viewer;
}
