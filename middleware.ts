import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const PROTECTED = ['/account', '/admin'];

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

  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;
  const supabase = createServerClient(url, key, { cookies: {
    getAll: () => request.cookies.getAll(),
    setAll: (cookiesToSet: { name: string; value: string; options: CookieOptions }[]) => {
      cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
      response = NextResponse.next({ request });
      cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
    },
  }});
  // Refreshes the session cookie so server components always see the signed-in user.
  let user = null;
  try {
    ({ data: { user } } = await supabase.auth.getUser());
  } catch (error) {
    // Supabase unreachable: let the page load rather than failing every request.
    console.error('Session refresh failed.', error);
    return response;
  }

  const { pathname, search } = request.nextUrl;
  if (!user && PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    const login = request.nextUrl.clone();
    login.pathname = '/login';
    login.search = '';
    login.searchParams.set('next', `${pathname}${search}`);
    if (pathname.startsWith('/admin')) login.searchParams.set('mode', 'owner');
    return NextResponse.redirect(login);
  }
  return response;
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|images/|api/checkout/webhook).*)'] };
