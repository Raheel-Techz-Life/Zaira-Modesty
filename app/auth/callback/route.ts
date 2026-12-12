import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isAllowlistedAdmin } from '@/lib/auth';
import { syncOwnerRole } from '@/lib/admin-auth';

function safePath(value: string | null, fallback: string) {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/login')) return fallback;
  return value;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const mode = searchParams.get('mode') === 'owner' ? 'owner' : 'customer';
  if (!code) return NextResponse.redirect(new URL(`/login?error=oauth&mode=${mode}`, origin));

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) return NextResponse.redirect(new URL(`/login?error=oauth&mode=${mode}`, origin));
  const user = data.user;
  const meta = user.user_metadata ?? {};

  // Keep the profile in step with the Google account (name, email, photo) without touching the role.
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
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
      if (profile?.role !== 'admin') {
        return NextResponse.redirect(new URL('/login?mode=owner&error=not_admin', origin));
      }
    }
    return NextResponse.redirect(new URL(safePath(searchParams.get('next'), '/admin'), origin));
  }
  // Shoppers (and the owner signing in from the shop) go back to where they were, or the home page.
  return NextResponse.redirect(new URL(safePath(searchParams.get('next'), '/'), origin));
}
