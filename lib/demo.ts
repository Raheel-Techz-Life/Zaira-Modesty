import 'server-only';
import { createHash, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

/*
 * Owner demo: a read-only preview of the dashboard with sample orders, opened with a private link
 * (/owner-demo/enter?key=…). It never touches real orders or customers and every save is refused.
 * Disabled unless DEMO_ACCESS_CODE (8+ characters) is set on the server.
 */
export const DEMO_COOKIE = 'zm_owner_demo';

function code() {
  const value = process.env.DEMO_ACCESS_CODE?.trim() ?? '';
  return value.length >= 8 ? value : '';
}

export function demoCookieValue() {
  const c = code();
  return c ? createHash('sha256').update(`zaira-demo:${c}`).digest('hex') : '';
}

export function isValidDemoCode(input: string) {
  const c = code();
  if (!c || !input) return false;
  const a = createHash('sha256').update(input).digest();
  const b = createHash('sha256').update(c).digest();
  return timingSafeEqual(a, b);
}

export async function isDemoSession() {
  const expected = demoCookieValue();
  if (!expected) return false;
  const got = (await cookies()).get(DEMO_COOKIE)?.value ?? '';
  return got.length === expected.length && timingSafeEqual(Buffer.from(got), Buffer.from(expected));
}

export const DEMO_REFUSAL = 'This is the demo — nothing is saved. Sign in with the owner’s Google account to make real changes.';
