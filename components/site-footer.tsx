import Link from 'next/link';
import { Instagram, ShieldCheck, Truck, Gift } from 'lucide-react';
import type { Viewer } from '@/lib/auth';

export default function SiteFooter({ tagline, instagramUrl, viewer }: { tagline: string; instagramUrl: string; viewer: Viewer | null }) {
  return (
    <footer className="mt-16 bg-cocoa text-ivory sm:mt-24">
      <div className="border-b border-white/10">
        <div className="container-x grid gap-4 py-6 text-[13px] text-ivory/80 sm:grid-cols-3 sm:gap-6 sm:py-8">
          <p className="flex items-center gap-3"><Truck size={18} className="text-taupe" /> Carefully packed, shipped across India</p>
          <p className="flex items-center gap-3"><ShieldCheck size={18} className="text-taupe" /> Secure payments with Razorpay</p>
          <p className="flex items-center gap-3"><Gift size={18} className="text-taupe" /> Gift hampers, wrapped with love</p>
        </div>
      </div>
      <div className="container-x grid grid-cols-2 gap-x-6 gap-y-10 py-12 sm:py-16 md:grid-cols-[1.5fr_1fr_1fr_1fr] md:gap-12">
        <div className="col-span-2 md:col-span-1">
          <p className="font-serif text-[34px] font-medium tracking-[.2em]">ZAIRA</p>
          <p className="mt-1 text-[9px] uppercase tracking-[.55em] text-ivory/60">Modesty</p>
          <p className="mt-2 font-serif text-[17px] italic text-ivory/80">by Haniya</p>
          <p className="mt-6 max-w-xs text-[14px] leading-7 text-ivory/65">{tagline}</p>
          {instagramUrl && (
            <a href={instagramUrl} target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-[13px] transition hover:bg-white hover:text-cocoa">
              <Instagram size={16} /> Follow on Instagram
            </a>
          )}
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-[.22em] text-taupe">Shop</p>
          <ul className="mt-5 space-y-3 text-[14px] text-ivory/70">
            <li><Link className="hover:text-white" href="/collections">All pieces</Link></li>
            <li><Link className="hover:text-white" href="/collections?kind=abaya">Abayas</Link></li>
            <li><Link className="hover:text-white" href="/collections?kind=hijab">Hijabs</Link></li>
            <li><Link className="hover:text-white" href="/collections?kind=accessory">Accessories</Link></li>
            <li><Link className="hover:text-white" href="/collections?kind=hamper">Gift hampers</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-[.22em] text-taupe">Help</p>
          <ul className="mt-5 space-y-3 text-[14px] text-ivory/70">
            <li><Link className="hover:text-white" href="/#care">Abaya care</Link></li>
            <li><Link className="hover:text-white" href="/#faq">FAQs</Link></li>
            <li><Link className="hover:text-white" href="/#story">Our story</Link></li>
            <li><Link className="hover:text-white" href="/contact">Contact us</Link></li>
            <li><Link className="hover:text-white" href="/policies/shipping">Shipping</Link></li>
            <li><Link className="hover:text-white" href="/policies/refunds">Returns &amp; refunds</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-[.22em] text-taupe">Account</p>
          <ul className="mt-5 space-y-3 text-[14px] text-ivory/70">
            {viewer ? (
              <>
                <li><Link className="hover:text-white" href="/account">My profile</Link></li>
                <li><Link className="hover:text-white" href="/account#orders">My orders</Link></li>
                {viewer.isAdmin && <li><Link className="hover:text-white" href="/admin">Owner dashboard</Link></li>}
              </>
            ) : (
              <>
                <li><Link className="hover:text-white" href="/login">Sign in</Link></li>
              </>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col justify-between gap-2 py-6 text-[12px] text-ivory/45 sm:flex-row">
          <p>© {new Date().getFullYear()} Zaira Modesty. All rights reserved.</p>
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            <Link className="hover:text-white" href="/policies/terms">Terms</Link>
            <Link className="hover:text-white" href="/policies/privacy">Privacy</Link>
            <Link className="hover:text-white" href="/policies/refunds">Refunds</Link>
            <Link className="hover:text-white" href="/contact">Contact</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
