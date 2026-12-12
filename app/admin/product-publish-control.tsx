'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toggleProductPublished } from './actions/products';
import { unwrap } from '@/lib/action-result';

export default function ProductPublishControl({ id, active }: { id: string; active: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function toggle() {
    setBusy(true);
    setError('');
    try {
      unwrap(await toggleProductPublished(id, !active));
      router.refresh();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Could not change publish status.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="shrink-0 text-right">
      <button type="button" onClick={toggle} disabled={busy} className="border border-[#ded5cd] px-3 py-2 text-[9px] uppercase tracking-[.12em] disabled:opacity-50">
        {busy ? 'Saving…' : active ? 'Take off store' : 'Publish to store'}
      </button>
      {error && <p role="alert" className="mt-2 max-w-48 text-[10px] leading-4 text-red-700">{error}</p>}
    </div>
  );
}
