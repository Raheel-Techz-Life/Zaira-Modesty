import DraftCheckout from '@/components/draft-checkout';
import { getPublishedProducts } from '@/lib/catalog';

export default async function CheckoutPage() {
  const catalog = await getPublishedProducts();
  const checkoutConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL
    && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    && process.env.SUPABASE_SERVICE_ROLE_KEY
    && process.env.RAZORPAY_KEY_ID
    && process.env.RAZORPAY_KEY_SECRET
    && process.env.RAZORPAY_WEBHOOK_SECRET,
  );
  return <DraftCheckout catalog={catalog} checkoutConfigured={checkoutConfigured} />;
}
