'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ChevronDown, Instagram, LayoutDashboard, LogOut, Menu, Package, Search, ShoppingBag, Sparkles, UserRound, X } from 'lucide-react';
import { useCart } from './cart-provider';
import Avatar from './avatar';
import { signOut } from '@/app/actions/auth';
import type { Viewer } from '@/lib/auth';

const NAV = [
  { href: '/collections', label: 'Shop all' },
  { href: '/collections?kind=hijab', label: 'Hijabs' },
  { href: '/collections?kind=accessory', label: 'Accessories' },
  { href: '/collections?kind=hamper', label: 'Gift hampers' },
  { href: '/#story', label: 'Our story' },
];

export function Logo({ className = '' }: { className?: string }) {
  return (
    <Link href="/" aria-label="Zaira Modesty home" className={`group inline-flex flex-col items-center leading-none ${className}`}>
      <span className="relative font-serif text-[23px] font-medium tracking-[.18em] text-ink sm:text-[32px] sm:tracking-[.2em]">
        ZAIRA
        <Sparkles aria-hidden="true" size={11} strokeWidth={1.5} className="absolute -right-3 -top-0.5 text-clay transition-transform duration-500 group-hover:rotate-90" />
      </span>
      <span className="mt-1 flex items-center gap-1.5 text-[7.5px] uppercase tracking-[.45em] text-cocoa-soft sm:gap-2 sm:text-[8.5px] sm:tracking-[.55em]">
        <span className="h-px w-3 bg-taupe sm:w-4" />Modesty<span className="h-px w-3 bg-taupe sm:w-4" />
      </span>
    </Link>
  );
}

export default function SiteHeader({ viewer, announcement, instagramUrl }: { viewer: Viewer | null; announcement: string; instagramUrl: string }) {
  const { count, openDrawer, hydrated } = useCart();
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [bump, setBump] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const prevCount = useRef(count);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setMenuOpen(false); setSearchOpen(false); setAccountOpen(false); }, [pathname]);

  useEffect(() => {
    if (hydrated && count > prevCount.current) {
      setBump(true);
      const t = setTimeout(() => setBump(false), 450);
      prevCount.current = count;
      return () => clearTimeout(t);
    }
    prevCount.current = count;
  }, [count, hydrated]);

  useEffect(() => {
    if (!accountOpen) return;
    const close = (event: MouseEvent) => {
      if (!accountRef.current?.contains(event.target as Node)) setAccountOpen(false);
    };
    const esc = (event: KeyboardEvent) => { if (event.key === 'Escape') setAccountOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [accountOpen]);

  useEffect(() => {
    document.body.style.overflow = menuOpen || searchOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen, searchOpen]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = String(new FormData(event.currentTarget).get('q') ?? '').trim();
    setSearchOpen(false);
    router.push(q ? `/collections?q=${encodeURIComponent(q)}` : '/collections');
  }

  return (
    <>
      <div className="overflow-hidden bg-cocoa py-2 text-[10px] uppercase tracking-[.22em] text-ivory/90 sm:py-2.5 sm:text-[11px]">
        <div className="flex w-max animate-marquee gap-12 whitespace-nowrap">
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} className="inline-flex items-center gap-12">
              <span>{announcement}</span><Sparkles size={11} className="text-taupe" aria-hidden="true" />
              <span>Free gift wrapping on hampers</span><Sparkles size={11} className="text-taupe" aria-hidden="true" />
            </span>
          ))}
        </div>
      </div>

      <header className={`sticky top-0 z-40 border-b transition-all duration-300 ${scrolled ? 'border-line bg-ivory/90 shadow-[0_6px_30px_-18px_rgba(58,44,36,.35)] backdrop-blur-xl' : 'border-transparent bg-ivory'}`}>
        <div className={`container-x grid grid-cols-[1fr_auto_1fr] items-center transition-all duration-300 ${scrolled ? 'h-[60px] sm:h-[68px]' : 'h-[64px] sm:h-[84px]'}`}>
          <div className="flex items-center gap-1">
            <button type="button" className="icon-btn -ml-2 lg:hidden" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
              <Menu size={21} strokeWidth={1.5} />
            </button>
            <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
              {NAV.map((item) => (
                <Link key={item.href} href={item.href} className="link-underline text-[13px] tracking-wide text-cocoa-soft hover:text-ink">{item.label}</Link>
              ))}
            </nav>
          </div>

          <Logo />

          <div className="-mr-2 flex items-center justify-end sm:mr-0 sm:gap-1">
            <button type="button" className="icon-btn h-10 w-10 sm:h-11 sm:w-11" aria-label="Search" onClick={() => setSearchOpen(true)}>
              <Search size={19} strokeWidth={1.5} />
            </button>
            {instagramUrl && (
              <a href={instagramUrl} target="_blank" rel="noreferrer" className="icon-btn hidden sm:inline-flex" aria-label="Instagram">
                <Instagram size={19} strokeWidth={1.5} />
              </a>
            )}

            {viewer ? (
              <div className="relative hidden sm:block" ref={accountRef}>
                <button type="button" onClick={() => setAccountOpen((v) => !v)} aria-expanded={accountOpen} aria-haspopup="menu"
                  className="flex items-center gap-1 rounded-full p-1 transition hover:bg-cream" aria-label="Your account">
                  <Avatar name={viewer.name} src={viewer.avatarUrl} size={32} />
                  <ChevronDown size={14} className={`hidden text-muted transition sm:block ${accountOpen ? 'rotate-180' : ''}`} />
                </button>
                {accountOpen && (
                  <div role="menu" className="absolute right-0 top-[calc(100%+10px)] w-64 origin-top-right animate-scale-in overflow-hidden rounded-2xl border border-line bg-white shadow-lift">
                    <div className="flex items-center gap-3 border-b border-line bg-cream/50 p-4">
                      <Avatar name={viewer.name} src={viewer.avatarUrl} size={40} />
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-ink">{viewer.name}</p>
                        <p className="truncate text-[12px] text-muted">{viewer.email}</p>
                      </div>
                    </div>
                    <div className="p-1.5 text-[13.5px]">
                      <Link role="menuitem" href="/account" className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-cream"><UserRound size={16} /> My profile</Link>
                      <Link role="menuitem" href="/account#orders" className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-cream"><Package size={16} /> My orders</Link>
                      {viewer.isAdmin && (
                        <Link role="menuitem" href="/admin" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-clay hover:bg-cream"><LayoutDashboard size={16} /> Owner dashboard</Link>
                      )}
                      <form action={signOut}>
                        <button role="menuitem" className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-muted hover:bg-cream hover:text-ink"><LogOut size={16} /> Sign out</button>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link href={`/login?next=${encodeURIComponent(pathname || '/')}`} className="icon-btn hidden h-10 w-10 sm:inline-flex sm:h-11 sm:w-11" aria-label="Sign in">
                <UserRound size={19} strokeWidth={1.5} />
              </Link>
            )}

            <button type="button" onClick={openDrawer} className={`icon-btn h-10 w-10 sm:h-11 sm:w-11 ${bump ? 'animate-bump' : ''}`} aria-label={`Shopping bag, ${count} items`}>
              <ShoppingBag size={19} strokeWidth={1.5} />
              {hydrated && count > 0 && (
                <span className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-clay px-1 text-[10px] font-medium text-white">{count}</span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 animate-fade-in bg-ink/40 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm animate-slide-left flex-col bg-ivory p-6">
            <div className="flex items-center justify-between">
              <Logo />
              <button type="button" className="icon-btn" aria-label="Close menu" onClick={() => setMenuOpen(false)}><X size={20} /></button>
            </div>
            <nav className="mt-10 flex flex-col">
              {NAV.map((item, i) => (
                <Link key={item.href} href={item.href} onClick={() => setMenuOpen(false)}
                  className="animate-fade-up border-b border-line py-4 font-serif text-[28px] text-ink" style={{ animationDelay: `${i * 50}ms` }}>
                  {item.label}
                </Link>
              ))}
            </nav>
            <div className="mt-auto space-y-3 pt-8">
              {viewer ? (
                <>
                  <Link href="/account" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3">
                    <Avatar name={viewer.name} src={viewer.avatarUrl} size={40} />
                    <span className="min-w-0"><span className="block truncate font-medium">{viewer.name}</span><span className="block text-[12px] text-muted">View profile & orders</span></span>
                  </Link>
                  {viewer.isAdmin && <Link href="/admin" className="btn-outline w-full">Owner dashboard</Link>}
                </>
              ) : (
                <Link href="/login" className="btn-primary w-full">Sign in</Link>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Search overlay */}
      {searchOpen && (
        <div className="fixed inset-0 z-50">
          <button type="button" aria-label="Close search" className="absolute inset-0 animate-fade-in bg-ink/40 backdrop-blur-sm" onClick={() => setSearchOpen(false)} />
          <div className="relative animate-fade-up bg-ivory pb-10 pt-8 shadow-lift">
            <div className="container-x">
              <div className="flex justify-end"><button type="button" className="icon-btn" aria-label="Close search" onClick={() => setSearchOpen(false)}><X size={20} /></button></div>
              <form onSubmit={submitSearch} className="mx-auto max-w-2xl">
                <label htmlFor="site-search" className="eyebrow">Search the collection</label>
                <div className="mt-3 flex items-center gap-3 border-b-2 border-cocoa pb-3">
                  <Search size={22} strokeWidth={1.5} className="text-muted" />
                  <input id="site-search" name="q" autoFocus placeholder="Chiffon, beige, gift hamper…" className="w-full bg-transparent font-serif text-[30px] text-ink outline-none placeholder:text-muted/50 sm:text-[38px]" />
                </div>
                <div className="mt-5 flex flex-wrap gap-2">
                  {['Chiffon', 'Modal', 'Satin', 'Neutral', 'Gift hamper', 'Undercap'].map((term) => (
                    <button key={term} type="button" className="chip" onClick={() => { setSearchOpen(false); router.push(`/collections?q=${encodeURIComponent(term)}`); }}>{term}</button>
                  ))}
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
