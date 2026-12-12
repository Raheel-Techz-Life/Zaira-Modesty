import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const PROTECTED = ['/account', '/admin'];
/** Carries the user verified here to server components, so pages skip a second round trip to Supabase. */
const VERIFIED_USER_HEADER = 'x-zm-verified-user';

export async function middleware(request: NextRequest) {
  // If Supabase didn't accept /auth/callback as the return address, it sends the user to the
  // Site URL with ?code=… instead. Finish the sign-in here rather than silently dropping it.
  const code = request.nextUrl.searchParams.get('code');
  if (code && !request.nextUrl.pathname.startsWith('/auth/') && !request.nextUrl.pathname.startsWith('/api/')) {
    const callback = request.nextUrl.clone();
    callback.pathname = '/auth/callback';
    callback.search = '';
    callback.searchParams.set('code', code);
    const rest = new URLSearchParams(request.nextUrl.searchParams);
    rest.delete('code');
    const nextPath = `${request.nextUrl.pathname}${rest.size ? `?${rest}` : ''}`;
    if (nextPath !== '/') callback.searchParams.set('next', nextPath);
    return NextResponse.redirect(callback);
  }

  // Never trust this header from the browser.
  const headers = new Headers(request.headers);
  headers.delete(VERIFIED_USER_HEADER);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next({ request: { headers } });

  const cookieWrites: { name: string; value: string; options: CookieOptions }[] = [];
  const supabase = createServerClient(url, key, { cookies: {
    getAll: () => request.cookies.getAll(),
    setAll: (cookiesToSet: { name: string; value: string; options: CookieOptions }[]) => {
      cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
      cookieWrites.push(...cookiesToSet);
    },
  }});

  // Refreshes the session cookie and verifies the user with Supabase (once per request).
  let user = null;
  try {
    ({ data: { user } } = await supabase.auth.getUser());
  } catch (error) {
    console.error('Session refresh failed.', error);
  }

  const { pathname, search } = request.nextUrl;
  let response: NextResponse;
  if (!user && PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    const login = request.nextUrl.clone();
    login.pathname = '/login';
    login.search = '';
    login.searchParams.set('next', `${pathname}${search}`);
    if (pathname.startsWith('/admin')) login.searchParams.set('mode', 'owner');
    response = NextResponse.redirect(login);
  } else {
    // Refreshed cookies must reach server components in this same request.
    headers.set('cookie', request.cookies.toString());
    if (user) {
      const verified = { id: user.id, email: user.email, phone: user.phone, user_metadata: user.user_metadata ?? {} };
      headers.set(VERIFIED_USER_HEADER, encodeURIComponent(JSON.stringify(verified)));
    }
    response = NextResponse.next({ request: { headers } });
  }
  cookieWrites.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
  return response;
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|images/|api/checkout/webhook).*)'] };
