'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Gift, Home, LayoutGrid, ShoppingBag, UserRound } from 'lucide-react';
import { useCart } from './cart-provider';
import Avatar from './avatar';
import type { Viewer } from '@/lib/auth';

/** App-style bottom navigation for phones and small tablets. */
export default function MobileTabBar({ viewer }: { viewer: Viewer | null }) {
  const pathname = usePathname();
  const { count, hydrated, openDrawer } = useCart();
  const item = 'flex flex-1 flex-col items-center justify-center gap-0.5 pt-2 pb-1.5 text-[10.5px] transition active:scale-95';
  const on = (match: boolean) => (match ? 'text-clay' : 'text-cocoa-soft');

  return (
    <nav aria-label="Quick navigation" className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ivory/95 shadow-[0_-8px_30px_-18px_rgba(58,44,36,.4)] backdrop-blur-xl lg:hidden">
      <div className="flex h-16">
        <Link href="/" className={`${item} ${on(pathname === '/')}`}><Home size={21} strokeWidth={1.6} />Home</Link>
        <Link href="/collections" className={`${item} ${on(pathname.startsWith('/collections') || pathname.startsWith('/products'))}`}><LayoutGrid size={21} strokeWidth={1.6} />Shop</Link>
        <Link href="/collections?kind=hamper" className={`${item} text-cocoa-soft`}><Gift size={21} strokeWidth={1.6} />Gifts</Link>
        <button type="button" onClick={openDrawer} className={`${item} relative text-cocoa-soft`} aria-label={`Bag, ${count} items`}>
          <span className="relative">
            <ShoppingBag size={21} strokeWidth={1.6} />
            {hydrated && count > 0 && <span className="absolute -right-2.5 -top-1.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-clay px-1 text-[10px] font-medium text-white">{count}</span>}
          </span>
          Bag
        </button>
        <Link href={viewer ? '/account' : `/login?next=${encodeURIComponent(pathname || '/')}`} className={`${item} ${on(pathname.startsWith('/account') || pathname.startsWith('/login'))}`}>
          {viewer ? <Avatar name={viewer.name} src={viewer.avatarUrl} size={22} className="ring-1" /> : <UserRound size={21} strokeWidth={1.6} />}
          {viewer ? 'Profile' : 'Sign in'}
        </Link>
      </div>
    </nav>
  );
}
