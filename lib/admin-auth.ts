import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

function getAllowedAdminEmails() {
  return new Set(
    (process.env.ADMIN_EMAILS ?? '')
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );
}

async function resolveAdminAccess() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError && authError.name !== 'AuthSessionMissingError') throw new Error(authError.message);

  const allowedEmails = getAllowedAdminEmails();
  const hasGoogleIdentity = user?.app_metadata.provider === 'google'
    || user?.identities?.some((identity) => identity.provider === 'google') === true;
  const emailAllowed = Boolean(
    hasGoogleIdentity
    && user?.email
    && allowedEmails.has(user.email.trim().toLowerCase()),
  );
  let profile: { role: string; full_name: string | null } | null = null;

  if (user && emailAllowed) {
    const { data, error } = await supabase
      .from('profiles')
      .select('role,full_name')
      .eq('id', user.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    profile = data;
  }

  return { supabase, user, profile, emailAllowed, allowlistConfigured: allowedEmails.size > 0 };
}

export async function isCurrentUserAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url && !key) return false;
  if (!url || !key) throw new Error('Both Supabase URL and anonymous key are required.');
  if (getAllowedAdminEmails().size === 0) return false;

  const { profile, emailAllowed } = await resolveAdminAccess();
  return emailAllowed && profile?.role === 'admin';
}

export async function requireAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) redirect('/login?setup=missing');

  const { supabase, user, profile, emailAllowed, allowlistConfigured } = await resolveAdminAccess();
  if (!allowlistConfigured) redirect('/login?error=owner_not_configured');
  if (!user) redirect('/login');
  if (!emailAllowed) redirect('/login?error=not_owner');
  if (!profile || profile.role !== 'admin') redirect('/login?error=not_admin');
  return { supabase, user, profile };
}
