'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const errorCode = new URLSearchParams(window.location.search).get('error');
    const setup = new URLSearchParams(window.location.search).get('setup');
    if (errorCode === 'oauth') setError('Google sign-in could not be completed. Please try again.');
    else if (errorCode === 'not_owner') setError('This Google account is not authorized for owner access.');
    else if (errorCode === 'not_admin') setError('This Google account needs the owner admin role before it can open the dashboard.');
    else if (errorCode === 'owner_not_configured') setError('Owner access is not configured. Set ADMIN_EMAILS and grant that account the admin role.');
    else if (setup === 'missing') setError('Owner sign-in is not configured yet. Add the Supabase project URL and public key, then enable Google in Supabase Auth.');
  }, []);

  async function signIn() {
    setBusy(true);
    setError('');
    try {
      const supabase = createClient();
      const requestedNext = new URLSearchParams(window.location.search).get('next') ?? '/admin';
      const next = requestedNext.startsWith('/') && !requestedNext.startsWith('//') ? requestedNext : '/admin';
      const { error: signInError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        },
      });
      if (signInError) throw signInError;
    } catch (signInError) {
      setError(signInError instanceof Error ? signInError.message : 'Unable to start sign in.');
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#fbf8f4] px-5">
      <div className="w-full max-w-sm border border-[#e8e0d8] bg-white p-9 text-center">
        <p className="font-serif text-3xl tracking-[.14em]">ZAIRA</p>
        <p className="mt-1 text-[8px] tracking-[.55em]">MODESTY · SIGN IN</p>
        <h1 className="mt-10 font-serif text-2xl">Welcome</h1>
        <p className="mt-2 text-xs leading-6 text-[#786d64]">Sign in with Google to continue to the owner dashboard or share a customer photo review.</p>
        <button onClick={signIn} disabled={busy} className="mt-8 w-full bg-[#302823] px-5 py-4 text-[10px] uppercase tracking-[.16em] text-white disabled:opacity-50">
          {busy ? 'Connecting…' : 'Continue with Google'}
        </button>
        {error && <p role="alert" className="mt-4 text-xs text-red-700">{error}</p>}
        <p className="mt-6 text-[10px] leading-5 text-[#9b9087]">Google sign-in alone does not grant administrator access. The account must match the server-side ADMIN_EMAILS allowlist and have the database admin role.</p>
      </div>
    </main>
  );
}
