export const dynamic = 'force-dynamic';

import SiteHeader from '@/components/site-header';
import SiteFooter from '@/components/site-footer';
import CartDrawer from '@/components/cart-drawer';
import Toaster from '@/components/toaster';
import MobileTabBar from '@/components/mobile-tab-bar';
import OwnerBar from '@/components/owner-bar';
import { getViewer } from '@/lib/auth';
import { getStorefrontContent } from '@/lib/storefront-content';

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [viewer, content] = await Promise.all([getViewer(), getStorefrontContent()]);
  return (
    <>
      <SiteHeader viewer={viewer} announcement={content.announcement} instagramUrl={content.instagramUrl} />
      <div className="min-h-[60vh]">{children}</div>
      <SiteFooter tagline={content.footerTagline} instagramUrl={content.instagramUrl} viewer={viewer} />
      <CartDrawer />
      <Toaster />
      <MobileTabBar viewer={viewer} />
      {viewer?.isAdmin && <OwnerBar />}
    </>
  );
}
