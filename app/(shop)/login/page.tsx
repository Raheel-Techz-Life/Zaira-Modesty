import { redirect } from 'next/navigation';
import LoginPanel from './login-panel';
import { getViewer } from '@/lib/auth';
import { supabaseConfigured } from '@/lib/catalog';

export const metadata = { title: 'Sign in | Zaira Modesty' };

function safeNext(value: unknown) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/login') ? value : '';
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const mode = params.mode === 'owner' ? 'owner' : 'customer';
  const next = safeNext(params.next);
  const error = typeof params.error === 'string' ? params.error : '';
  const viewer = await getViewer();

  // Already signed in: never ask again — send them where they were going.
  if (viewer && !error) {
    if (mode === 'owner' && viewer.isAdmin) redirect(next || '/admin');
    if (mode !== 'owner') redirect(next || (viewer.isAdmin ? '/admin' : '/account'));
  }

  return <LoginPanel initialMode={mode} next={next} error={error} configured={supabaseConfigured()} signedInAs={viewer?.email ?? ''} />;
}
