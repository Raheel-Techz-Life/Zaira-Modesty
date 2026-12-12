'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/');
}

/** Called by the login page right after Google's sign-in button has created the Supabase session. */
export async function completeGoogleSignIn(mode: 'customer' | 'owner', next: string) {
  const { finishSignIn } = await import('@/lib/post-login');
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'oauth', destination: `/login?error=oauth&mode=${mode}` };
  try {
    const result = await finishSignIn(user, mode === 'owner' ? 'owner' : 'customer', next);
    revalidatePath('/', 'layout');
    return result;
  } catch (finishError) {
    console.error('Post-sign-in step failed.', finishError);
    return { error: null, destination: '/' };
  }
}
