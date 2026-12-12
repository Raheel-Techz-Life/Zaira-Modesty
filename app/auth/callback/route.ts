import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { finishSignIn } from '@/lib/post-login';

/** Redirect-based Google sign-in (fallback when Google's own button can't be used). */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const mode = searchParams.get('mode') === 'owner' ? 'owner' : 'customer';
  if (!code) return NextResponse.redirect(new URL(`/login?error=oauth&mode=${mode}`, origin));

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) return NextResponse.redirect(new URL(`/login?error=oauth&mode=${mode}`, origin));

  const { destination } = await finishSignIn(data.user, mode, searchParams.get('next'));
  return NextResponse.redirect(new URL(destination, origin));
}
