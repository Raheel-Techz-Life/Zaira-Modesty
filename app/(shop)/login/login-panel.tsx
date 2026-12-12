'use client';
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { completeGoogleSignIn, signOut } from '@/app/actions/auth';

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';

type GoogleId = {
  initialize: (config: Record<string, unknown>) => void;
  renderButton: (el: HTMLElement, options: Record<string, unknown>) => void;
  cancel: () => void;
};
declare global { interface Window { google?: { accounts: { id: GoogleId } } } }

let gsiPromise: Promise<void> | null = null;
function loadGoogleScript() {
  if (window.google?.accounts?.id) return Promise.resolve();
  gsiPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => { gsiPromise = null; reject(new Error('Google sign-in could not load.')); };
    document.head.appendChild(script);
  });
  return gsiPromise;
}

async function makeNonce() {
  const raw = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  const hashed = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
  return { raw, hashed };
}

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
  const mode = initialMode;
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(ERRORS[error] ?? (configured ? '' : 'Sign-in is not configured yet. Add the Supabase URL and anon key, then enable Google in Supabase Auth.'));
  const router = useRouter();
  const buttonRef = useRef<HTMLDivElement>(null);
  const [gsiReady, setGsiReady] = useState(false);
  const [gsiFailed, setGsiFailed] = useState(false);
  const useGsi = configured && Boolean(GOOGLE_CLIENT_ID) && !gsiFailed;

  const handleCredential = useCallback(async (credential: string, rawNonce: string) => {
    setBusy(true);
    setMessage('');
    try {
      const supabase = createClient();
      const { error: idError } = await supabase.auth.signInWithIdToken({ provider: 'google', token: credential, nonce: rawNonce });
      if (idError) throw idError;
      const result = await completeGoogleSignIn(mode, next);
      if (result.error) await supabase.auth.signOut();
      router.replace(result.destination);
      router.refresh();
    } catch (signInError) {
      console.error(signInError);
      setMessage(signInError instanceof Error ? `Google sign-in failed: ${signInError.message}` : ERRORS.oauth);
      setBusy(false);
    }
  }, [mode, next, router]);

  // Google's own button: the consent popup names this site, not supabase.co.
  useEffect(() => {
    if (!useGsi) return;
    let cancelled = false;
    (async () => {
      try {
        await loadGoogleScript();
        const { raw, hashed } = await makeNonce();
        if (cancelled || !buttonRef.current || !window.google) return;
        const gid = window.google.accounts.id;
        gid.initialize({
          client_id: GOOGLE_CLIENT_ID,
          nonce: hashed,
          ux_mode: 'popup',
          use_fedcm_for_button: true,
          callback: (response: { credential?: string }) => {
            if (response.credential) void handleCredential(response.credential, raw);
            else setMessage(ERRORS.oauth);
          },
        });
        buttonRef.current.innerHTML = '';
        gid.renderButton(buttonRef.current, {
          type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', logo_alignment: 'center',
          width: Math.min(buttonRef.current.offsetWidth || 400, 400),
        });
        setGsiReady(true);
      } catch {
        if (!cancelled) setGsiFailed(true);
      }
    })();
    return () => { cancelled = true; window.google?.accounts.id.cancel(); };
  }, [useGsi, handleCredential]);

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
        {/* No role picker: everyone signs in the same way, and the server decides who the owner is
            from ADMIN_EMAILS. Owner wording appears only when someone was sent here from /admin. */}

        <div className="animate-fade-up">
          <p className="eyebrow">{owner ? 'Owner access' : 'Sign in or create an account'}</p>
          <h1 className="h-display mt-3 text-[40px] sm:text-[46px]">{owner ? 'Owner login' : 'Hello, lovely.'}</h1>
          <p className="mt-3 text-[15px] leading-7 text-muted">
            {owner
              ? 'Use the Google account registered as the store owner. You will go straight to your dashboard.'
              : 'One tap with Google. We will bring you right back to where you were — no passwords to remember.'}
          </p>

          {useGsi ? (
            <div className="mt-8">
              <div className={`relative flex min-h-[44px] justify-center ${busy ? 'pointer-events-none opacity-50' : ''}`}>
                <div ref={buttonRef} className="flex w-full max-w-[400px] justify-center" />
                {!gsiReady && <div className="absolute inset-0 mx-auto h-11 w-full max-w-[400px] animate-pulse rounded-full bg-cream" />}
              </div>
              {busy && <p className="mt-3 text-center text-[13px] text-muted">Signing you in…</p>}
              <button type="button" onClick={signIn} disabled={busy} className="mx-auto mt-4 block text-[12.5px] text-muted underline underline-offset-4 hover:text-ink">
                Button not working? Use the classic Google sign-in
              </button>
            </div>
          ) : (
            <button type="button" onClick={signIn} disabled={busy || !configured}
              className="mt-8 flex h-14 w-full items-center justify-center gap-3 rounded-full border border-line bg-white text-[15px] text-ink shadow-sm transition hover:border-cocoa/40 hover:shadow-soft disabled:opacity-50">
              {busy ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-clay" /> : <GoogleIcon />}
              {busy ? 'Connecting to Google…' : 'Continue with Google'}
            </button>
          )}

          {message && <p role="alert" className="mt-5 rounded-2xl border border-clay/25 bg-clay/5 p-4 text-[13.5px] leading-6 text-clay">{message}</p>}

          {signedInAs && (
            <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-cream/70 p-4 text-[13px] text-cocoa-soft">
              <span>Signed in as <strong className="font-medium">{signedInAs}</strong></span>
              <form action={signOut}><button className="underline underline-offset-4 hover:text-ink">Switch account</button></form>
            </div>
          )}

          <p className="mt-8 text-[12.5px] leading-6 text-muted">
            {owner
              ? 'Only the store owner’s Google account can open the dashboard.'
              : 'By continuing you agree to receive order updates by email. We never share your details.'}
          </p>
        </div>
      </div>
    </main>
  );
}
