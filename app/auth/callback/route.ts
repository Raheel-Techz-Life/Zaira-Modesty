import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { finishSignIn } from '@/lib/post-login';

/** Redirect-based Google sign-in (fallback when Google's own button can't be used). */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const mode = searchParams.get('mode') === 'owner' ? 'owner' : 'customer';
  if (!code) return NextResponse.redirect(new URL(`/login?error=oauth&mode=${mode}`, origin));

  const failed = NextResponse.redirect(new URL(`/login?error=oauth&mode=${mode}`, origin));
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return failed;

  let user;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.user) return failed;
    user = data.user;
  } catch (exchangeError) {
    console.error('Google sign-in exchange failed.', exchangeError);
    return failed;
  }

  try {
    const { destination } = await finishSignIn(user, mode, searchParams.get('next'));
    return NextResponse.redirect(new URL(destination, origin));
  } catch (finishError) {
    // The session already exists; never strand the user on an error page over profile bookkeeping.
    console.error('Post-sign-in step failed.', finishError);
    return NextResponse.redirect(new URL('/', origin));
  }
}
