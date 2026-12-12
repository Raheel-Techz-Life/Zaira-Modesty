'use client';

import { useFormStatus } from 'react-dom';
import { LogOut } from 'lucide-react';
import { signOut } from '@/app/actions/auth';

function Inner({ className, label }: { className: string; label: string }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} aria-busy={pending} className={`${className} disabled:opacity-70`}>
      {pending ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <LogOut size={16} />}
      {pending ? 'Signing out…' : label}
    </button>
  );
}

/** Sign-out form with instant feedback while the server clears the session. */
export default function SignOutButton({ className = '', label = 'Sign out' }: { className?: string; label?: string }) {
  return <form action={signOut}><Inner className={className} label={label} /></form>;
}
