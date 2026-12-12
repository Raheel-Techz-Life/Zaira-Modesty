'use client';
/* eslint-disable @next/next/no-img-element */

import { useState } from 'react';
import { LayoutDashboard, ShoppingBag, Sparkles } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { signOut } from '@/app/actions/auth';

const ERRORS: Record<string, string> = {
  oauth: 'Google sign-in could not be completed. Please try again.',
  not_admin: 'This Google account is not the store owner. Sign in with the owner account, or continue shopping as a customer.',
  role_sync: 'Your email is on the owner list, but the server could not grant admin access. Add SUPABASE_SERVICE_ROLE_KEY to the server environment and try again.',
};

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export default function LoginPanel({ initialMode, next, error, configured, signedInAs }: {
  initialMode: 'customer' | 'owner'; next: string; error: string; configured: boolean; signedInAs: string;
}) {
  const [mode, setMode] = useState(initialMode);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(ERRORS[error] ?? (configured ? '' : 'Sign-in is not configured yet. Add the Supabase URL and anon key, then enable Google in Supabase Auth.'));

  async function signIn() {
    setBusy(true);
    setMessage('');
    try {
      const supabase = createClient();
      const callback = new URL('/auth/callback', window.location.origin);
      callback.searchParams.set('mode', mode);
      if (next) callback.searchParams.set('next', next);
      const { error: signInError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: callback.toString(), queryParams: { prompt: 'select_account' } },
      });
      if (signInError) throw signInError;
    } catch (signInError) {
      setMessage(signInError instanceof Error ? signInError.message : 'Unable to start sign in.');
      setBusy(false);
    }
  }

  const owner = mode === 'owner';
  return (
    <main className="container-x grid min-h-[70vh] items-start gap-10 py-6 sm:items-center sm:py-12 lg:grid-cols-2">
      <div className="relative hidden h-full min-h-[560px] overflow-hidden rounded-[36px] lg:block">
        <img src={owner ? '/images/pexels-beige-hijab.jpg' : '/images/unsplash-brown-hijab.jpg'} alt="" className="absolute inset-0 h-full w-full animate-fade-in object-cover" key={mode} />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-10 text-ivory">
          <Sparkles className="text-taupe" size={22} />
          <p className="mt-4 font-serif text-[40px] leading-tight">{owner ? 'Your store, beautifully run.' : 'Welcome to Zaira.'}</p>
          <p className="mt-3 max-w-sm text-[15px] text-ivory/75">{owner ? 'Add hijabs, accessories and gift hampers, manage orders and edit your homepage.' : 'Save your details for faster checkout, track orders and share your looks.'}</p>
        </div>
      </div>

      <div className="mx-auto w-full max-w-md">
        <div className="grid grid-cols-2 rounded-full bg-cream p-1" role="tablist" aria-label="Sign in as">
          {([['customer', 'Customer', ShoppingBag], ['owner', 'Store owner', LayoutDashboard]] as const).map(([value, label, Icon]) => (
            <button key={value} role="tab" aria-selected={mode === value} type="button" onClick={() => { setMode(value); setMessage(''); }}
              className={`flex items-center justify-center gap-2 rounded-full py-2.5 text-[13.5px] transition ${mode === value ? 'bg-white text-ink shadow-soft' : 'text-muted hover:text-ink'}`}>
              <Icon size={15} /> {label}
            </button>
          ))}
        </div>

        <div key={mode} className="mt-8 animate-fade-up sm:mt-10">
          <p className="eyebrow">{owner ? 'Owner access' : 'Sign in or create an account'}</p>
          <h1 className="h-display mt-3 text-[40px] sm:text-[46px]">{owner ? 'Owner login' : 'Hello, lovely.'}</h1>
          <p className="mt-3 text-[15px] leading-7 text-muted">
            {owner
              ? 'Use the Google account registered as the store owner. You will go straight to your dashboard.'
              : 'One tap with Google. We will bring you right back to where you were — no passwords to remember.'}
          </p>

          <button type="button" onClick={signIn} disabled={busy || !configured}
            className="mt-8 flex h-14 w-full items-center justify-center gap-3 rounded-full border border-line bg-white text-[15px] text-ink shadow-sm transition hover:border-cocoa/40 hover:shadow-soft disabled:opacity-50">
            {busy ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-clay" /> : <GoogleIcon />}
            {busy ? 'Connecting to Google…' : 'Continue with Google'}
          </button>

          {message && <p role="alert" className="mt-5 rounded-2xl border border-clay/25 bg-clay/5 p-4 text-[13.5px] leading-6 text-clay">{message}</p>}

          {signedInAs && (
            <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-cream/70 p-4 text-[13px] text-cocoa-soft">
              <span>Signed in as <strong className="font-medium">{signedInAs}</strong></span>
              <form action={signOut}><button className="underline underline-offset-4 hover:text-ink">Switch account</button></form>
            </div>
          )}

          <p className="mt-8 text-[12.5px] leading-6 text-muted">
            {owner
              ? 'Owner access is granted only to emails listed in the server’s ADMIN_EMAILS setting. Customers signing in here are sent back to the shop.'
              : 'By continuing you agree to receive order updates by email. We never share your details.'}
          </p>
        </div>
      </div>
    </main>
  );
}
