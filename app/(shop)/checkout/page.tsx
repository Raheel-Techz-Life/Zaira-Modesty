import DraftCheckout from '@/components/draft-checkout';
import { getPublishedProducts } from '@/lib/catalog';
import { getViewer } from '@/lib/auth';
import { getSavedAddresses } from '@/lib/account';

export const metadata = { title: 'Checkout | Zaira Modesty' };

export default async function CheckoutPage() {
  const [catalog, viewer] = await Promise.all([getPublishedProducts(), getViewer()]);
  const addresses = viewer ? await getSavedAddresses(viewer.id) : [];
  const checkoutConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL
    && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    && process.env.SUPABASE_SERVICE_ROLE_KEY
    && process.env.RAZORPAY_KEY_ID
    && process.env.RAZORPAY_KEY_SECRET,
  );
  return <DraftCheckout catalog={catalog} checkoutConfigured={checkoutConfigured} viewer={viewer} addresses={addresses} />;
}
