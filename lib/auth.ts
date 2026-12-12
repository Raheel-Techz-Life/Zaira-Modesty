import 'server-only';
import { cache } from 'react';
import type { User } from '@supabase/supabase-js';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { supabaseConfigured } from '@/lib/catalog';

export type Viewer = {
  id: string;
  email: string;
  name: string;
  avatarUrl: string;
  phone: string;
  isAdmin: boolean;
};

export type ProfileRow = {
  full_name: string | null;
  email?: string | null;
  phone?: string | null;
  avatar_url?: string | null;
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
    // The database role is what RLS checks; the allowlist is the owner's server-side source of truth.
    isAdmin: profile?.role === 'admin' || isAllowlistedAdmin(user.email),
  };
}

async function loadProfile(supabase: Awaited<ReturnType<typeof createClient>>, userId: string): Promise<ProfileRow | null> {
  const { data, error } = await supabase.from('profiles')
    .select('full_name,email,phone,avatar_url,role').eq('id', userId).maybeSingle();
  if (!error) return data;
  // Older schema without the new profile columns.
  const legacy = await supabase.from('profiles').select('full_name,role').eq('id', userId).maybeSingle();
  return legacy.data ?? null;
}

/** The signed-in shopper or owner, or null. Cached per request. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  if (!supabaseConfigured()) return null;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  return viewerFrom(user, await loadProfile(supabase, user.id));
});

export async function requireViewer(next = '/account') {
  const viewer = await getViewer();
  if (!viewer) redirect(`/login?next=${encodeURIComponent(next)}`);
  return viewer;
}
