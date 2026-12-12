import { unstable_rethrow } from 'next/navigation';
import { ZodError } from 'zod';

/*
 * In production, Next.js replaces the message of any error THROWN by a server action with a generic
 * "An error occurred in the Server Components render…". So actions return their errors instead, and
 * the client unwraps them — the owner and customers see the real, friendly message.
 */
export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

export async function safeAction<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (error) {
    unstable_rethrow(error); // let redirect() / notFound() work as usual
    console.error(error);
    if (error instanceof ZodError) return { ok: false, error: error.issues[0]?.message ?? 'Please check the details and try again.' };
    return { ok: false, error: error instanceof Error && error.message ? error.message : 'Something went wrong. Please try again.' };
  }
}

/** Client side: turn a returned error back into a thrown one, with its real message. */
export function unwrap<T>(result: ActionResult<T>): T {
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
