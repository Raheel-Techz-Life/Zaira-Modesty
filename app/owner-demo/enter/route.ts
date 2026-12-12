import { NextResponse } from 'next/server';
import { DEMO_COOKIE, demoCookieValue, isValidDemoCode } from '@/lib/demo';

/** /owner-demo/enter?key=… → sets a one-day demo cookie. A wrong or missing code looks like any missing page. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  if (!isValidDemoCode(url.searchParams.get('key') ?? '')) return new NextResponse('Not found', { status: 404 });
  const response = NextResponse.redirect(new URL('/owner-demo', url.origin));
  response.cookies.set(DEMO_COOKIE, demoCookieValue(), { httpOnly: true, secure: url.protocol === 'https:', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 });
  return response;
}
